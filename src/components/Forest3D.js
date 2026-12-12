import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, PanResponder, PixelRatio, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Alert } from '../lib/alert';
import { GLView } from 'expo-gl';
import { useFocusEffect } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { createRenderer, present } from '../lib/three/renderer';
import { createForestWorld, createSingleTreeWorld } from '../lib/three/forestWorld';
import { createAvatarWorld } from '../lib/three/avatar';
import { colors } from '../lib/theme';
import { getTreeType } from '../lib/treeStages';
import { getColor } from '../lib/collection';
import { fileUri, sharePhoto } from '../lib/photo';
import { t } from '../lib/i18n';

// 植えたものの名前（自分でつけた名前があればそれ）と色
function labelOf(f) {
  const t = getTreeType(f.type);
  const c = getColor(f.type, f.color);
  return { title: `${t.emoji} ${f.name || t.name}`, sub: `${c.rare ? '✨' : ''}${f.name ? `${t.name} · ` : ''}${c.name}` };
}

// 3Dの森を変えるときのエラーで、画面ごと止まらないようにする
function safely(fn) {
  try {
    fn();
  } catch (e) {
    console.warn('[Forest3D] update error', e?.message ?? e);
  }
}

// GLView の上で three.js のシーンを毎フレーム描く。画面が見えていないときは止める。
// フリーズ対策：
//  - 1フレームの中でエラーが起きても、次のフレームは必ず予約する（ループが止まらない）
//  - 画面に戻ったとき・アプリに戻ったときは、ループを必ずかけ直す
//  - 見張り役が1秒ごとに確認して、描画が止まっていたら再スタートする
function useRenderLoop(world) {
  const loop = useRef({ visible: true, frame: null, ctx: null, tick: null, lastTick: 0, errors: 0 });

  // ループをかけ直す（すでに予約があれば取り消してから）
  const restart = useCallback(() => {
    const st = loop.current;
    if (!st.ctx || !st.tick || !st.visible) return;
    if (st.frame) cancelAnimationFrame(st.frame);
    st.ctx.last = Date.now();
    st.frame = requestAnimationFrame(st.tick);
  }, []);

  useEffect(() => {
    const st = loop.current;
    st.tick = () => {
      st.frame = null;
      const c = st.ctx;
      if (!c) return;
      // 写真を撮っている間は、絵を描きかえない
      if (st.paused) {
        if (st.visible) st.frame = requestAnimationFrame(st.tick);
        return;
      }
      const now = Date.now();
      st.lastTick = now;
      const dt = Math.min(0.05, (now - c.last) / 1000);
      c.last = now;
      try {
        // 動きの計算でエラーが起きても、絵は描く（止まって見えないように）
        try {
          world.update(dt);
        } finally {
          present(c.renderer, world.scene, world.camera, c.gl);
        }
        st.errors = 0;
      } catch (e) {
        // 1回のエラーで森を止めない（同じエラーが続くときだけ、ログに残す）
        st.errors += 1;
        if (st.errors === 1 || st.errors % 120 === 0) console.warn('[Forest3D] frame error', e?.message ?? e);
      }
      if (st.visible) st.frame = requestAnimationFrame(st.tick);
    };
    // 見張り役：見えているのに1.5秒以上描画されていなければ、かけ直す
    const watchdog = setInterval(() => {
      if (st.visible && st.ctx && Date.now() - st.lastTick > 1500) restart();
    }, 1000);
    // アプリが前に戻ってきたら、かけ直す
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') restart();
    });
    return () => {
      clearInterval(watchdog);
      sub.remove();
      if (st.frame) cancelAnimationFrame(st.frame);
      st.frame = null;
      st.ctx = null;
      st.resize?.disconnect();
      st.resize = null;
    };
  }, [world, restart]);

  useFocusEffect(
    useCallback(() => {
      const st = loop.current;
      st.visible = true;
      restart();
      return () => {
        st.visible = false;
      };
    }, [restart])
  );

  const onContextCreate = useCallback(
    (gl) => {
      const st = loop.current;
      const { renderer, width, height } = createRenderer(gl);
      world.setAspect(width / height);
      st.ctx = { gl, renderer, last: Date.now() };
      // Web：canvas の大きさが最初のまま固定されてしまうので、入れものの大きさに合わせ続ける
      const canvas = Platform.OS === 'web' ? gl.canvas : null;
      if (canvas?.parentElement && typeof ResizeObserver !== 'undefined') {
        const fit = () => {
          const w = canvas.parentElement.clientWidth;
          const h = canvas.parentElement.clientHeight;
          if (!w || !h) return;
          const dpr = window.devicePixelRatio || 1;
          canvas.style.width = `${w}px`;
          canvas.style.height = `${h}px`;
          canvas.width = Math.round(w * dpr);
          canvas.height = Math.round(h * dpr);
          renderer.setSize(Math.round(w * dpr), Math.round(h * dpr), false);
          world.setAspect(w / h);
        };
        fit();
        st.resize?.disconnect();
        st.resize = new ResizeObserver(fit);
        st.resize.observe(canvas.parentElement);
      }
      if (!st.frame) st.frame = requestAnimationFrame(() => st.tick?.());
    },
    [world]
  );

  // 写真用：いまの森を描いて、画面に出す前の絵を写真にする（描いたあとに撮ると真っ黒になることがあるため）
  const snapshot = useCallback(
    async (glView) => {
      const st = loop.current;
      const c = st.ctx;
      if (!c || !glView) return null;
      st.paused = true;
      try {
        c.renderer.render(world.scene, world.camera);
        c.gl.flush?.();
        // Web 版は形式の書き方がちがい、写真はファイルではなくデータ（Blob）で返ってくる
        const shot = await glView.takeSnapshotAsync({ format: Platform.OS === 'web' ? 'image/jpeg' : 'jpeg', compress: 0.92 });
        const out = shot?.localUri || shot?.uri;
        if (!out) return null;
        return typeof out === 'string' ? out : URL.createObjectURL(out);
      } finally {
        c.gl.endFrameEXP?.();
        st.paused = false;
        restart();
      }
    },
    [world, restart]
  );

  return { onContextCreate, snapshot };
}

const TAP_MOVE = 8;

// three.js で描く3Dの「わたしの森」
// - 指でなぞると森が回る（上下で角度）、2本指でズーム、花をタップすると揺れて、その花に寄る（onSelect(id)）
// - editing のときは花をドラッグして植えかえられる（onMove(id, { fx, fy })）
// - onTouching(true/false) で外側のスクロールを止められる
// - timeOfDay: 'morning' | 'day' | 'evening' | 'night'
// - onExpand があれば全画面ボタン、写真ボタンで森の写真をシェアできる
export default function Forest3D({ forest, editing = false, onMove, onTouching, onSelect, selectedId = null, timeOfDay = 'day', onExpand, onPhoto, height = 300, style, toolsTop = 10, weather = 'sunny', season = 'summer', decorations = [], goldenReady = false, onGolden, avatar, activity = 'stand' }) {
  const [world] = useState(createForestWorld);
  const worldRef = useRef(world);
  const glRef = useRef(null);
  const [measured, setSize] = useState(null);
  // 大きさがまだ測れていないときは、画面の大きさで仮に表示する（森が出ないことがないように）
  const win = useWindowDimensions();
  const size = measured ?? { w: win.width, h: typeof height === 'number' ? height : win.height };
  // カーソルを合わせた（スマホではタップした）ものの名前ラベル { id, x, y }
  const [label, setLabel] = useState(null);
  const labelTimer = useRef(null);
  const { onContextCreate, snapshot } = useRenderLoop(world);

  useEffect(() => {
    safely(() => world.setForest(forest));
  }, [world, forest]);

  useEffect(() => {
    world.setTimeOfDay(timeOfDay);
  }, [world, timeOfDay]);

  useEffect(() => {
    safely(() => world.setWeather(weather, season));
  }, [world, weather, season, timeOfDay]);

  const decoKey = decorations.join(',');
  useEffect(() => {
    safely(() => world.setDecorations(decoKey ? decoKey.split(',') : []));
  }, [world, decoKey]);

  const avatarKey = JSON.stringify(avatar ?? {});
  useEffect(() => {
    safely(() => world.setAvatar(JSON.parse(avatarKey)));
  }, [world, avatarKey]);

  useEffect(() => {
    world.setActivity(activity);
  }, [world, activity]);

  useEffect(() => {
    world.setGolden(goldenReady);
  }, [world, goldenReady, timeOfDay]);

  useEffect(() => {
    world.focus(selectedId);
  }, [world, selectedId, forest]);

  // 森の写真を撮ってシェア
  const takePhoto = async () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      const uri = fileUri(await snapshot(glRef.current));
      if (!uri) throw new Error('no photo');
      // onPhoto があれば渡す（投稿・シェア・保存をえらぶ画面へ）。なければそのままシェア
      if (onPhoto) onPhoto(uri);
      else await sharePhoto(uri);
    } catch (e) {
      console.warn('[Forest3D] photo error', e?.message ?? e);
      Alert.alert(t('写真が撮れませんでした', "Couldn't take a photo"), t('もう一度ためしてください', 'Please try again'));
    }
  };

  // 指の操作。PanResponder は最初に作ったものが使われ続けるので、最新の値は ref から読む
  const latest = useRef({});
  useEffect(() => {
    latest.current = { editing, onMove, onTouching, onSelect, onGolden, size, showLabel };
  });
  const gesture = useRef(null);
  const idle = useRef(null);

  const toNdc = (x, y) => {
    const s = latest.current.size;
    return [(x / s.w) * 2 - 1, -(y / s.h) * 2 + 1];
  };

  // ラベルを出す。タップのときは少ししたら消す
  function showLabel(next, autoHide) {
    if (labelTimer.current) clearTimeout(labelTimer.current);
    setLabel(next);
    if (next && autoHide) labelTimer.current = setTimeout(() => setLabel(null), 2500);
  }

  // パソコン（Web）：マウスを動かすと、その下にある花や木の名前を出す
  const hoverProps =
    Platform.OS === 'web'
      ? {
          onPointerMove: (e) => {
            if (!size || gesture.current) return;
            const { offsetX, offsetY } = e.nativeEvent;
            const hit = world.pickTree((offsetX / size.w) * 2 - 1, -(offsetY / size.h) * 2 + 1);
            if (hit) {
              if (!label || label.id !== hit.id || Math.abs(label.x - offsetX) + Math.abs(label.y - offsetY) > 6) showLabel({ id: hit.id, x: offsetX, y: offsetY });
            } else if (label) showLabel(null);
          },
          onPointerLeave: () => showLabel(null),
        }
      : {};
  const labelFlower = label && forest.find((f) => f.id === label.id);
  const labelText = labelFlower && labelOf(labelFlower);

  const end = () => {
    gesture.current = null;
    latest.current.onTouching?.(false);
    // しばらく触らなければ、またゆっくり回りはじめる
    idle.current = setTimeout(() => worldRef.current.setAuto(true), 4000);
  };

  const [responder] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        const world = worldRef.current;
        const { locationX, locationY } = e.nativeEvent;
        latest.current.onTouching?.(true);
        if (idle.current) clearTimeout(idle.current);
        world.setAuto(false);
        const g = {
          x: locationX,
          y: locationY,
          moved: 0,
          start: Date.now(),
          az: world.orbit.azimuth,
          el: world.orbit.elevation,
          zoom: world.orbit.zoom,
          pinch: null,
          drag: null,
        };
        if (latest.current.editing && latest.current.size) {
          const tree = world.pickTree(...toNdc(locationX, locationY));
          if (tree) {
            g.drag = tree;
            // つかんだ場所（花の上のほうをつかむことが多い）と根もとのずれ。動かすときにこの分だけずらして、花が指から飛ばないようにする
            const at = world.groundPoint(...toNdc(locationX, locationY));
            g.off = at ? { x: tree.holder.position.x - at.x, z: tree.holder.position.z - at.z } : { x: 0, z: 0 };
            world.lift(tree, true);
            Haptics.selectionAsync().catch(() => {});
          }
        }
        gesture.current = g;
      },
      onPanResponderMove: (e, s) => {
        const g = gesture.current;
        const world = worldRef.current;
        if (!g || !latest.current.size) return;
        const touches = e.nativeEvent.touches;
        g.moved = Math.max(g.moved, Math.hypot(s.dx, s.dy));

        if (touches.length >= 2) {
          // 2本指：ズーム
          const dist = Math.hypot(touches[0].pageX - touches[1].pageX, touches[0].pageY - touches[1].pageY);
          if (!g.pinch) g.pinch = { dist, zoom: world.orbit.zoom };
          world.orbit.zoom = Math.min(3.2, Math.max(0.4, g.pinch.zoom * (dist / g.pinch.dist)));
          return;
        }
        if (g.drag) {
          // 木を植えかえ
          const p = world.groundPoint(...toNdc(g.x + s.dx, g.y + s.dy));
          if (p) g.pos = world.moveTree(g.drag, p.x + g.off.x, p.z + g.off.z);
          return;
        }
        // 1本指：回す
        world.orbit.azimuth = g.az - (s.dx / latest.current.size.w) * Math.PI * 1.2;
        world.orbit.elevation = Math.min(1.25, Math.max(0.12, g.el + (s.dy / latest.current.size.h) * 1.4));
      },
      onPanResponderRelease: (e, s) => {
        const g = gesture.current;
        const world = worldRef.current;
        if (!g) return;
        if (g.drag) {
          world.lift(g.drag, false);
          if (g.pos) latest.current.onMove?.(g.drag.id, g.pos);
        } else if (g.moved < TAP_MOVE && Date.now() - g.start < 400 && latest.current.size && world.pickGolden(...toNdc(g.x, g.y))) {
          // 金色のちょうちょをつかまえた
          latest.current.onGolden?.();
        } else if (g.moved < TAP_MOVE && Date.now() - g.start < 400 && latest.current.size) {
          const tree = world.pickTree(...toNdc(g.x, g.y));
          if (tree) {
            world.shake(tree);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          }
          latest.current.onSelect?.(tree ? tree.id : null);
          latest.current.showLabel?.(tree ? { id: tree.id, x: g.x, y: g.y } : null, true);
        }
        end();
      },
      onPanResponderTerminate: () => {
        const g = gesture.current;
        if (g?.drag) worldRef.current.lift(g.drag, false);
        end();
      },
    })
  );

  useEffect(
    () => () => {
      if (idle.current) clearTimeout(idle.current);
      if (labelTimer.current) clearTimeout(labelTimer.current);
    },
    []
  );

  const resetView = () => {
    world.resetView();
    onSelect?.(null);
  };

  return (
    <View
      style={[styles.wrap, { height }, style]}
      onLayout={(e) => {
        const { width: w, height: h } = e.nativeEvent.layout;
        setSize((old) => (old && Math.abs(old.w - w) < 1 && Math.abs(old.h - h) < 1 ? old : { w, h }));
      }}
    >
      {(
        <View style={[StyleSheet.absoluteFill, Platform.OS === 'web' && labelText && { cursor: 'pointer' }]} {...responder.panHandlers} {...hoverProps}>
          <GLView
            ref={glRef}
            // 大きさが変わったら作り直す
            key={`${Math.round(size.w * PixelRatio.get())}x${Math.round(size.h * PixelRatio.get())}`}
            style={StyleSheet.absoluteFill}
            onContextCreate={onContextCreate}
            msaaSamples={4}
          />
        </View>
      )}
      {labelText && size && (
        <View
          pointerEvents="none"
          style={[
            styles.label,
            {
              left: Math.min(Math.max(8, label.x - 80), size.w - 168),
              top: label.y > 70 ? label.y - 62 : label.y + 18,
            },
          ]}
        >
          <Text style={styles.labelTitle} numberOfLines={1}>
            {labelText.title}
          </Text>
          <Text style={styles.labelSub} numberOfLines={1}>
            {labelText.sub}
          </Text>
        </View>
      )}
      {forest.length === 0 && (
        <View style={styles.emptyBox} pointerEvents="none">
          <Text style={styles.empty}>{t('まだ何も植えていません', 'Nothing planted yet')}</Text>
          <Text style={styles.emptySub}>{t('勉強して花や木を育てると、ここに植えられます', 'Study to grow flowers and trees, then plant them here')}</Text>
        </View>
      )}
      <View style={[styles.tools, { top: toolsTop }]}>
        <Pressable onPress={resetView} hitSlop={6} style={({ pressed }) => [styles.tool, pressed && { opacity: 0.6 }]}>
          <Ionicons name="refresh" size={17} color={colors.text} />
        </Pressable>
        <Pressable onPress={takePhoto} hitSlop={6} style={({ pressed }) => [styles.tool, pressed && { opacity: 0.6 }]}>
          <Ionicons name="camera-outline" size={18} color={colors.text} />
        </Pressable>
        {onExpand && (
          <Pressable onPress={onExpand} hitSlop={6} style={({ pressed }) => [styles.tool, pressed && { opacity: 0.6 }]}>
            <Ionicons name="expand-outline" size={17} color={colors.text} />
          </Pressable>
        )}
      </View>
      {editing && (
        <View style={styles.editBadge} pointerEvents="none">
          <Text style={styles.editBadgeText}>{t('植えかえ中', 'Rearranging')}</Text>
        </View>
      )}
    </View>
  );
}

// いま育てている木を3Dで1本表示（ゆっくり回る。タップで揺れる、なぞると回せる）
export function Tree3D({ type, water, color, size = 130 }) {
  const [world] = useState(createSingleTreeWorld);
  const { onContextCreate } = useRenderLoop(world);

  useEffect(() => {
    world.setTree(type, water, color);
  }, [world, type, water, color]);

  const [responder] = useState(() => {
    let last = 0;
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        last = 0;
      },
      onPanResponderMove: (e, s) => {
        world.spin((s.dx - last) * 0.02);
        last = s.dx;
      },
      onPanResponderRelease: (e, s) => {
        if (Math.hypot(s.dx, s.dy) < TAP_MOVE) {
          world.shake();
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        }
      },
    });
  });

  return (
    <View style={{ width: size, height: size * 1.15 }} {...responder.panHandlers}>
      <GLView style={StyleSheet.absoluteFill} onContextCreate={onContextCreate} msaaSamples={4} />
    </View>
  );
}

// 設定画面の「わたし」のプレビュー
export function AvatarPreview({ look, size = 150 }) {
  const [world] = useState(createAvatarWorld);
  const { onContextCreate } = useRenderLoop(world);
  const key = JSON.stringify(look ?? {});
  useEffect(() => {
    world.setLook(JSON.parse(key));
  }, [world, key]);
  return (
    <View style={{ width: size, height: size * 1.1 }}>
      <GLView style={StyleSheet.absoluteFill} onContextCreate={onContextCreate} msaaSamples={4} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#CDEBF8',
  },
  label: {
    position: 'absolute',
    width: 160,
    alignItems: 'center',
    backgroundColor: 'rgba(20,28,22,0.82)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  labelTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
  },
  labelSub: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 1,
  },
  emptyBox: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 18,
    alignItems: 'center',
  },
  empty: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  emptySub: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.sub,
    marginTop: 4,
  },
  tools: {
    position: 'absolute',
    right: 10,
    top: 10,
    gap: 8,
  },
  tool: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editBadge: {
    position: 'absolute',
    left: 10,
    top: 10,
    borderRadius: 12,
    backgroundColor: colors.break,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  editBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '800',
  },
});
