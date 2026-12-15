/**
 * Gerak aset hidden-systems. Sebelumnya logika ini ditulis manual di scene demo
 * sehingga aset yang sama diam kalau dipakai di scene lain. Sekarang ikut asetnya.
 * Semua fungsi murni dari t (aman untuk seek frame-per-frame).
 */
const frac = v => v - Math.floor(v);

const MOTION = {
  hs_fx_water_flow_pulses: g => (t, o = {}) => {
    const k = o.intensity ?? 1, sp = o.speed ?? 1, n = g.children.length;
    g.visible = k > 0.02;
    g.children.forEach((c, i) => {
      const cy = frac(t * 1.4 * sp + i / n);
      c.position.x = -0.6 + cy * 1.2;
      c.scale.setScalar(k * (0.7 + 0.3 * Math.sin(cy * Math.PI)));
    });
  },

  hs_fx_electric_current_pulses: g => (t, o = {}) => {
    const k = o.intensity ?? 1, sp = o.speed ?? 1, n = g.children.length;
    g.visible = k > 0.02;
    g.children.forEach((c, i) => {
      const cy = frac(t * 2.1 * sp + i / n);
      c.position.x = -0.6 + cy * 1.2;
      c.scale.set(1.8 * k, 0.8 * k, 0.8 * k);
    });
  },

  hs_fx_heat_thermal_wave: g => (t, o = {}) => {
    const k = o.intensity ?? 1, sp = o.speed ?? 1, n = g.children.length;
    g.visible = k > 0.02;
    g.children.forEach((c, i) => {
      const cy = frac(t * 0.5 * sp + i / n);
      c.position.y = 0.1 + cy * 0.55;
      c.position.x = (i - 1.5) * 0.24 + Math.sin((cy + i) * Math.PI * 2) * 0.03;
      c.scale.setScalar(k * (0.25 + 0.75 * Math.sin(cy * Math.PI)));
    });
  },

  hs_pipe_corroded_leak: g => {
    const spray = g.getObjectByName('leak_spray');
    return (t, o = {}) => {
      const k = o.intensity ?? 1, n = spray.children.length;
      spray.visible = k > 0.02;
      spray.children.forEach((d, i) => {
        const cy = frac(t * 1.1 + i / n);
        d.position.set((cy - 0.5) * 0.25, 0.32 + Math.sin(cy * Math.PI) * 0.35, 0.05 + cy * 0.35);
        d.scale.setScalar(k * (0.6 + 0.4 * Math.sin(cy * Math.PI)));
      });
    };
  },

  hs_valve_gate_wheel: g => {
    const wheel = g.getObjectByName('valve_wheel');
    return (t, o = {}) => { wheel.rotation.y = o.angle ?? t * 3.5; };
  }
};

export function withMotion(def) {
  const make = MOTION[def.id];
  if (!make) return def;
  const build = def.build;
  return {
    ...def,
    animated: true,
    build: params => {
      const obj = build(params);
      obj.userData.seek = make(obj);
      return obj;
    }
  };
}

export const MOTION_IDS = Object.keys(MOTION);
