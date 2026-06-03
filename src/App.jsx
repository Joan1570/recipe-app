import { useState, useEffect, useRef } from "react";
 
// ─── 颜色系统 ─────────────────────────────────────────────────────────────────
const C = {
  ink: "#1a1208",
  parchment: "#faf6ee",
  cream: "#f2ead8",
  spice: "#c0622a",
  spiceLight: "#e07a44",
  herb: "#4a7c59",
  herbLight: "#6aab7c",
  gold: "#d4a017",
  goldLight: "#f0c040",
  muted: "#8a7a62",
  border: "#ddd0b8",
  white: "#ffffff",
  shadow: "rgba(26,18,8,0.12)",
  red: "#c0392b",
};
 
// ─── 默认菜谱数据 ──────────────────────────────────────────────────────────────
const DEFAULT_RECIPES = [
  {
    id: 1,
    name: "蒜蓉炒时蔬",
    emoji: "🥬",
    tag: "家常",
    baseServings: 2,
    ingredients: [
      { id: "i1", name: "小白菜", amount: 300, unit: "g" },
      { id: "i2", name: "大蒜", amount: 4, unit: "瓣" },
      { id: "i3", name: "食用油", amount: 2, unit: "汤匙" },
      { id: "i4", name: "盐", amount: 0.5, unit: "茶匙" },
      { id: "i5", name: "生抽", amount: 1, unit: "汤匙" },
    ],
    steps: [
      { id: "s1", text: "大蒜切末，小白菜洗净切段备用。", timer: null },
      { id: "s2", text: "热锅冷油，油热后下蒜末爆香。", timer: 30 },
      { id: "s3", text: "下小白菜大火翻炒，加盐和生抽调味。", timer: 120 },
      { id: "s4", text: "炒至菜叶软糯，即可出锅装盘。", timer: null },
    ],
    notes: "大火快炒保留营养，不宜久炒。",
  },
  {
    id: 2,
    name: "番茄鸡蛋汤",
    emoji: "🍅",
    tag: "汤品",
    baseServings: 3,
    ingredients: [
      { id: "i1", name: "番茄", amount: 2, unit: "个" },
      { id: "i2", name: "鸡蛋", amount: 3, unit: "个" },
      { id: "i3", name: "葱花", amount: 10, unit: "g" },
      { id: "i4", name: "盐", amount: 1, unit: "茶匙" },
      { id: "i5", name: "香油", amount: 0.5, unit: "茶匙" },
      { id: "i6", name: "水", amount: 800, unit: "ml" },
    ],
    steps: [
      { id: "s1", text: "番茄切块，鸡蛋打散备用。", timer: null },
      { id: "s2", text: "锅中加水烧沸，下番茄块煮至软烂出沙。", timer: 300 },
      { id: "s3", text: "转小火，缓慢淋入蛋液，用筷子轻轻划散成蛋花。", timer: 60 },
      { id: "s4", text: "加盐调味，滴几滴香油，撒葱花出锅。", timer: null },
    ],
    notes: "蛋液要慢慢淋入，才能形成漂亮的蛋花。",
  },
];
 
// ─── 工具函数 ─────────────────────────────────────────────────────────────────
function fmtTime(s) {
  if (!s) return "";
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}小时${m > 0 ? m + "分" : ""}`;
  if (m > 0) return `${m}分${sec > 0 ? sec + "秒" : ""}`;
  return `${sec}秒`;
}
 
function scaleAmount(amount, base, current) {
  const scaled = (amount * current) / base;
  return Number.isInteger(scaled) ? scaled : parseFloat(scaled.toFixed(1));
}
 
function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}
 
// ─── localStorage 存取 ────────────────────────────────────────────────────────
function loadRecipes() {
  try {
    const saved = localStorage.getItem("recipe_app_data");
    if (saved) return JSON.parse(saved);
  } catch {}
  return DEFAULT_RECIPES;
}
 
function saveRecipes(recipes) {
  try {
    localStorage.setItem("recipe_app_data", JSON.stringify(recipes));
  } catch {}
}
 
// ─── 导出菜谱为 JSON 文件 ─────────────────────────────────────────────────────
function exportRecipes(recipes) {
  const data = JSON.stringify(recipes, null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const date = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `菜谱备份_${date}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
 
// ─── 从 JSON 文件导入菜谱 ─────────────────────────────────────────────────────
function importRecipes(file, onSuccess, onError) {
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result);
      if (!Array.isArray(data)) throw new Error("格式错误");
      onSuccess(data);
    } catch {
      onError("文件格式不正确，请使用本应用导出的备份文件。");
    }
  };
  reader.readAsText(file);
}
 
// ─── 计时器组件 ───────────────────────────────────────────────────────────────
function StepTimer({ seconds }) {
  const [remaining, setRemaining] = useState(seconds);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const ref = useRef(null);
 
  useEffect(() => {
    setRemaining(seconds);
    setRunning(false);
    setDone(false);
  }, [seconds]);
 
  useEffect(() => {
    if (running) {
      ref.current = setInterval(() => {
        setRemaining((r) => {
          if (r <= 1) {
            clearInterval(ref.current);
            setRunning(false);
            setDone(true);
            return 0;
          }
          return r - 1;
        });
      }, 1000);
    } else {
      clearInterval(ref.current);
    }
    return () => clearInterval(ref.current);
  }, [running]);
 
  const pct = ((seconds - remaining) / seconds) * 100;
  const bg = done ? C.herb : running ? C.spice : C.cream;
  const textColor = done || running ? C.white : C.ink;
 
  return (
    <div style={{
      display: "inline-flex", alignItems: "center", gap: 8,
      background: bg,
      border: `1.5px solid ${done ? C.herbLight : running ? C.spiceLight : C.border}`,
      borderRadius: 20, padding: "4px 12px 4px 8px", transition: "all 0.3s",
    }}>
      <svg width={26} height={26} viewBox="0 0 26 26">
        <circle cx={13} cy={13} r={10} fill="none" stroke={C.border} strokeWidth={3} />
        <circle cx={13} cy={13} r={10} fill="none"
          stroke={done ? C.goldLight : C.gold} strokeWidth={3} strokeLinecap="round"
          strokeDasharray={`${2 * Math.PI * 10}`}
          strokeDashoffset={`${2 * Math.PI * 10 * (1 - pct / 100)}`}
          transform="rotate(-90 13 13)"
          style={{ transition: "stroke-dashoffset 1s linear" }} />
        <text x={13} y={17} textAnchor="middle" fontSize={7}
          fill={done || running ? C.white : C.ink} fontFamily="monospace" fontWeight="bold">
          {done ? "✓" : running
            ? `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`
            : fmtTime(seconds)}
        </text>
      </svg>
      <span style={{ fontSize: 12, fontWeight: 600, color: textColor }}>
        {done ? "完成！" : running ? "计时中…" : fmtTime(seconds)}
      </span>
      <button onClick={() => {
        if (done) { setRemaining(seconds); setDone(false); }
        else setRunning(!running);
      }} style={{
        background: "none", border: "none", cursor: "pointer",
        fontSize: 14, color: done || running ? C.white : C.spice, padding: 0,
      }}>
        {done ? "↺" : running ? "⏸" : "▶"}
      </button>
    </div>
  );
}
 
// ─── 菜谱表单（新增 / 编辑）──────────────────────────────────────────────────
const TAGS = ["家常", "汤品", "硬菜", "甜点", "主食", "其他"];
const EMOJIS = ["🍲", "🍅", "🥩", "🍜", "🍱", "🥤", "🥖", "🍗", "🥗", "🍰"];
 
function emptyRecipe() {
  return {
    id: genId(),
    name: "",
    emoji: "🍲",
    tag: "家常",
    baseServings: 2,
    ingredients: [{ id: genId(), name: "", amount: "", unit: "g" }],
    steps: [{ id: genId(), text: "", timer: "" }],
    notes: "",
  };
}
 
function RecipeForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState(initial
    ? {
        ...initial,
        ingredients: initial.ingredients.map(i => ({ ...i })),
        steps: initial.steps.map(s => ({ ...s, timer: s.timer ?? "" })),
      }
    : emptyRecipe());
  const [errors, setErrors] = useState({});
 
  function setField(key, val) {
    setForm((f) => ({ ...f, [key]: val }));
  }
 
  function setIngField(id, key, val) {
    setForm((f) => ({
      ...f,
      ingredients: f.ingredients.map((i) => i.id === id ? { ...i, [key]: val } : i),
    }));
  }
  function addIng() {
    setForm((f) => ({
      ...f,
      ingredients: [...f.ingredients, { id: genId(), name: "", amount: "", unit: "g" }],
    }));
  }
  function removeIng(id) {
    setForm((f) => ({ ...f, ingredients: f.ingredients.filter((i) => i.id !== id) }));
  }
 
  function setStepField(id, key, val) {
    setForm((f) => ({
      ...f,
      steps: f.steps.map((s) => s.id === id ? { ...s, [key]: val } : s),
    }));
  }
  function addStep() {
    setForm((f) => ({
      ...f,
      steps: [...f.steps, { id: genId(), text: "", timer: "" }],
    }));
  }
  function removeStep(id) {
    setForm((f) => ({ ...f, steps: f.steps.filter((s) => s.id !== id) }));
  }
 
  function validate() {
    const e = {};
    if (!form.name.trim()) e.name = "请填写菜名";
    if (form.ingredients.some((i) => !i.name.trim())) e.ing = "食材名不能为空";
    if (form.steps.some((s) => !s.text.trim())) e.step = "步骤描述不能为空";
    setErrors(e);
    return Object.keys(e).length === 0;
  }
 
  function handleSave() {
    if (!validate()) return;
    const clean = {
      ...form,
      baseServings: Number(form.baseServings) || 2,
      ingredients: form.ingredients.map((i) => ({
        ...i,
        amount: parseFloat(i.amount) || 0,
      })),
      steps: form.steps.map((s) => ({
        ...s,
        timer: s.timer !== "" && s.timer !== null ? Number(s.timer) : null,
      })),
    };
    onSave(clean);
  }
 
  const inp = {
    width: "100%", padding: "9px 12px",
    border: `1.5px solid ${C.border}`, borderRadius: 10,
    background: C.white, color: C.ink,
    fontSize: 14, outline: "none", boxSizing: "border-box",
    fontFamily: "inherit",
  };
  const lbl = { fontSize: 12, fontWeight: 700, color: C.muted, marginBottom: 6, display: "block", letterSpacing: 0.5 };
 
  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(26,18,8,0.6)",
      display: "flex", alignItems: "flex-start", justifyContent: "center",
      zIndex: 200, overflowY: "auto", padding: "20px 0 60px",
      backdropFilter: "blur(4px)",
    }}>
      <div style={{
        background: C.parchment, borderRadius: 20, padding: 24,
        width: "min(560px, 94vw)",
        boxShadow: `0 24px 60px ${C.shadow}`,
        border: `1.5px solid ${C.border}`,
        marginTop: 8,
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <h2 style={{ margin: 0, fontSize: 20, fontFamily: "'Noto Serif SC', serif", color: C.ink }}>
            {initial ? "✏️ 编辑菜谱" : "➕ 新建菜谱"}
          </h2>
          <button onClick={onCancel} style={{ background: "none", border: "none", fontSize: 22, cursor: "pointer", color: C.muted }}>×</button>
        </div>
 
        {/* 菜名 */}
        <div style={{ marginBottom: 18 }}>
          <label style={lbl}>菜名 *</label>
          <input value={form.name} onChange={(e) => setField("name", e.target.value)}
            placeholder="例：红烧排骨" style={inp} />
          {errors.name && <p style={{ color: C.red, fontSize: 12, marginTop: 4 }}>{errors.name}</p>}
        </div>
 
        {/* 图标 + 分类 + 份数 */}
        <div style={{ display: "flex", gap: 12, marginBottom: 18, flexWrap: "wrap" }}>
          <div>
            <label style={lbl}>图标</label>
            <select value={form.emoji} onChange={(e) => setField("emoji", e.target.value)}
              style={{ ...inp, width: "auto", fontSize: 20, padding: "6px 10px" }}>
              {EMOJIS.map((e) => <option key={e} value={e}>{e}</option>)}
            </select>
          </div>
          <div style={{ flex: 1, minWidth: 100 }}>
            <label style={lbl}>分类</label>
            <select value={form.tag} onChange={(e) => setField("tag", e.target.value)} style={inp}>
              {TAGS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div style={{ width: 80 }}>
            <label style={lbl}>份数</label>
            <input type="number" min={1} max={20} value={form.baseServings}
              onChange={(e) => setField("baseServings", e.target.value)}
              style={{ ...inp, textAlign: "center" }} />
          </div>
        </div>
 
        {/* 食材 */}
        <div style={{ marginBottom: 18 }}>
          <label style={lbl}>食材清单 *</label>
          {errors.ing && <p style={{ color: C.red, fontSize: 12, marginBottom: 6 }}>{errors.ing}</p>}
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {form.ingredients.map((ing, idx) => (
              <div key={ing.id} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <span style={{ fontSize: 12, color: C.muted, minWidth: 18, textAlign: "right" }}>{idx + 1}</span>
                <input value={ing.name} onChange={(e) => setIngField(ing.id, "name", e.target.value)}
                  placeholder="食材名" style={{ ...inp, flex: 2 }} />
                <input type="number" value={ing.amount}
                  onChange={(e) => setIngField(ing.id, "amount", e.target.value)}
                  placeholder="用量" style={{ ...inp, flex: 1, textAlign: "center" }} />
                <input value={ing.unit} onChange={(e) => setIngField(ing.id, "unit", e.target.value)}
                  placeholder="单位" style={{ ...inp, flex: 1 }} />
                {form.ingredients.length > 1 && (
                  <button onClick={() => removeIng(ing.id)} style={{
                    background: "none", border: "none", cursor: "pointer",
                    color: C.red, fontSize: 20, padding: "0 2px", flexShrink: 0, lineHeight: 1,
                  }}>×</button>
                )}
              </div>
            ))}
          </div>
          <button onClick={addIng} style={{
            marginTop: 10, padding: "7px 16px",
            background: C.cream, border: `1.5px solid ${C.border}`,
            borderRadius: 10, cursor: "pointer", fontSize: 13,
            color: C.herb, fontWeight: 700,
          }}>＋ 添加食材</button>
        </div>
 
        {/* 步骤 */}
        <div style={{ marginBottom: 18 }}>
          <label style={lbl}>烹饪步骤 *</label>
          {errors.step && <p style={{ color: C.red, fontSize: 12, marginBottom: 6 }}>{errors.step}</p>}
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {form.steps.map((step, idx) => (
              <div key={step.id} style={{
                background: C.cream, borderRadius: 12, padding: 14,
                border: `1.5px solid ${C.border}`,
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: C.spice }}>第 {idx + 1} 步</span>
                  {form.steps.length > 1 && (
                    <button onClick={() => removeStep(step.id)} style={{
                      background: "none", border: "none", cursor: "pointer",
                      color: C.red, fontSize: 13, fontWeight: 600,
                    }}>删除</button>
                  )}
                </div>
                <textarea value={step.text}
                  onChange={(e) => setStepField(step.id, "text", e.target.value)}
                  placeholder="描述这个步骤…" rows={2}
                  style={{ ...inp, resize: "vertical", lineHeight: 1.6 }} />
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 10 }}>
                  <span style={{ fontSize: 12, color: C.muted, whiteSpace: "nowrap" }}>⏱ 计时（秒）</span>
                  <input type="number" min={0}
                    value={step.timer}
                    onChange={(e) => setStepField(step.id, "timer", e.target.value)}
                    placeholder="留空则无计时"
                    style={{ ...inp, flex: 1 }} />
                  {step.timer !== "" && step.timer > 0 && (
                    <span style={{ fontSize: 12, color: C.herb, whiteSpace: "nowrap" }}>
                      = {fmtTime(Number(step.timer))}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
          <button onClick={addStep} style={{
            marginTop: 10, padding: "7px 16px",
            background: C.cream, border: `1.5px solid ${C.border}`,
            borderRadius: 10, cursor: "pointer", fontSize: 13,
            color: C.herb, fontWeight: 700,
          }}>＋ 添加步骤</button>
        </div>
 
        {/* 贴士 */}
        <div style={{ marginBottom: 22 }}>
          <label style={lbl}>小贴士（选填）</label>
          <textarea value={form.notes} onChange={(e) => setField("notes", e.target.value)}
            placeholder="例：大火快炒才能保留营养…" rows={2}
            style={{ ...inp, resize: "vertical", lineHeight: 1.6 }} />
        </div>
 
        <div style={{ display: "flex", gap: 12 }}>
          <button onClick={onCancel} style={{
            flex: 1, padding: "13px 0",
            background: C.cream, border: `1.5px solid ${C.border}`,
            borderRadius: 12, cursor: "pointer", fontSize: 14, color: C.muted, fontWeight: 600,
          }}>取消</button>
          <button onClick={handleSave} style={{
            flex: 2, padding: "13px 0",
            background: `linear-gradient(135deg, ${C.spice}, ${C.spiceLight})`,
            border: "none", borderRadius: 12, cursor: "pointer",
            fontSize: 15, fontWeight: 700, color: C.white,
          }}>💾 保存菜谱</button>
        </div>
      </div>
    </div>
  );
}
 
// ─── 菜谱详情页 ───────────────────────────────────────────────────────────────
function RecipeDetail({ recipe, onBack, onEdit, onDelete }) {
  const [servings, setServings] = useState(recipe.baseServings);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const totalTimer = recipe.steps.reduce((a, s) => a + (s.timer || 0), 0);
 
  return (
    <div style={{ maxWidth: 680, margin: "0 auto", padding: "0 0 80px" }}>
      {/* 顶部横幅 */}
      <div style={{
        background: `linear-gradient(150deg, ${C.spice} 0%, #8b3a1a 100%)`,
        borderRadius: "0 0 28px 28px", padding: "24px 24px 32px",
        marginBottom: 24, position: "relative", overflow: "hidden",
      }}>
        <div style={{
          position: "absolute", top: -20, right: -20,
          fontSize: 120, opacity: 0.15, lineHeight: 1, userSelect: "none",
        }}>{recipe.emoji}</div>
        <button onClick={onBack} style={{
          background: "rgba(255,255,255,0.18)", border: "none", color: C.white,
          borderRadius: 10, padding: "6px 14px", cursor: "pointer", fontSize: 13, marginBottom: 16,
        }}>← 返回</button>
        <div style={{ fontSize: 48, marginBottom: 8 }}>{recipe.emoji}</div>
        <h1 style={{
          margin: "0 0 10px", color: C.white,
          fontFamily: "'Noto Serif SC', serif", fontSize: 24, fontWeight: 900,
        }}>{recipe.name}</h1>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ background: "rgba(255,255,255,0.2)", color: C.white, borderRadius: 20, padding: "3px 12px", fontSize: 12 }}>
            #{recipe.tag}
          </span>
          {totalTimer > 0 && (
            <span style={{ background: "rgba(255,255,255,0.2)", color: C.white, borderRadius: 20, padding: "3px 12px", fontSize: 12 }}>
              ⏱ 约 {fmtTime(totalTimer)}
            </span>
          )}
          <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
            <button onClick={onEdit} style={{
              background: "rgba(255,255,255,0.22)", border: "none", color: C.white,
              borderRadius: 10, padding: "6px 14px", cursor: "pointer", fontSize: 13, fontWeight: 600,
            }}>✏️ 编辑</button>
            <button onClick={() => setConfirmDelete(true)} style={{
              background: "rgba(192,57,43,0.5)", border: "none", color: C.white,
              borderRadius: 10, padding: "6px 14px", cursor: "pointer", fontSize: 13, fontWeight: 600,
            }}>🗑 删除</button>
          </div>
        </div>
      </div>
 
      {/* 删除确认条 */}
      {confirmDelete && (
        <div style={{
          background: "#fff5f5", border: `1.5px solid ${C.red}`,
          borderRadius: 14, padding: "14px 18px", marginBottom: 20,
          display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap",
        }}>
          <span style={{ flex: 1, fontSize: 14, color: C.ink }}>
            确定删除「{recipe.name}」？此操作不可撤销。
          </span>
          <button onClick={() => setConfirmDelete(false)} style={{
            padding: "8px 16px", background: C.cream, border: `1.5px solid ${C.border}`,
            borderRadius: 10, cursor: "pointer", fontSize: 13,
          }}>取消</button>
          <button onClick={onDelete} style={{
            padding: "8px 16px", background: C.red, border: "none",
            borderRadius: 10, cursor: "pointer", fontSize: 13, color: C.white, fontWeight: 700,
          }}>确认删除</button>
        </div>
      )}
 
      {/* 份数调整 */}
      <div style={{
        background: C.white, border: `1.5px solid ${C.border}`,
        borderRadius: 16, padding: "14px 20px", marginBottom: 20,
        display: "flex", alignItems: "center", gap: 16,
        boxShadow: `0 2px 12px ${C.shadow}`,
      }}>
        <span style={{ fontSize: 20 }}>👥</span>
        <span style={{ flex: 1, fontSize: 14, color: C.ink, fontWeight: 600 }}>调整份数</span>
        <button onClick={() => setServings((s) => Math.max(1, s - 1))} style={{
          width: 32, height: 32, borderRadius: "50%",
          background: C.cream, border: `1.5px solid ${C.border}`,
          cursor: "pointer", fontSize: 18, color: C.spice, fontWeight: 700,
        }}>−</button>
        <span style={{
          minWidth: 40, textAlign: "center",
          fontSize: 22, fontWeight: 800, color: C.spice,
          fontFamily: "'Noto Serif SC', serif",
        }}>{servings}</span>
        <button onClick={() => setServings((s) => s + 1)} style={{
          width: 32, height: 32, borderRadius: "50%",
          background: C.spice, border: "none",
          cursor: "pointer", fontSize: 18, color: C.white, fontWeight: 700,
        }}>＋</button>
        <span style={{ fontSize: 13, color: C.muted }}>人份</span>
      </div>
 
      {/* 食材 */}
      <section style={{ marginBottom: 22 }}>
        <h2 style={{
          fontSize: 15, color: C.ink, margin: "0 0 12px",
          fontFamily: "'Noto Serif SC', serif",
          display: "flex", gap: 8, alignItems: "center",
        }}>
          <span style={{ background: C.gold, color: C.white, borderRadius: 8, padding: "2px 10px", fontSize: 12, fontWeight: 700 }}>材料</span>
          <span style={{ color: C.muted, fontSize: 12, fontWeight: 400 }}>
            基础 {recipe.baseServings} 份 → 已换算 {servings} 份
          </span>
        </h2>
        <div style={{
          background: C.white, border: `1.5px solid ${C.border}`,
          borderRadius: 16, overflow: "hidden", boxShadow: `0 2px 12px ${C.shadow}`,
        }}>
          {recipe.ingredients.map((ing, idx) => (
            <div key={ing.id} style={{
              display: "flex", alignItems: "center", padding: "12px 20px",
              borderBottom: idx < recipe.ingredients.length - 1 ? `1px solid ${C.cream}` : "none",
              background: idx % 2 === 0 ? C.white : C.parchment,
            }}>
              <span style={{ flex: 1, fontSize: 14, color: C.ink }}>{ing.name}</span>
              <span style={{ fontWeight: 700, color: C.spice, fontSize: 15, fontFamily: "'Noto Serif SC', serif" }}>
                {scaleAmount(ing.amount, recipe.baseServings, servings)}
                <span style={{ fontWeight: 400, fontSize: 12, color: C.muted, marginLeft: 3 }}>{ing.unit}</span>
              </span>
            </div>
          ))}
        </div>
      </section>
 
      {/* 步骤 */}
      <section style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 15, color: C.ink, margin: "0 0 12px", fontFamily: "'Noto Serif SC', serif", display: "flex", gap: 8 }}>
          <span style={{ background: C.spice, color: C.white, borderRadius: 8, padding: "2px 10px", fontSize: 12, fontWeight: 700 }}>步骤</span>
        </h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {recipe.steps.map((step, idx) => (
            <div key={step.id} style={{
              background: C.white, border: `1.5px solid ${C.border}`,
              borderRadius: 16, padding: "16px 20px", boxShadow: `0 2px 8px ${C.shadow}`,
            }}>
              <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
                <div style={{
                  minWidth: 28, height: 28, borderRadius: "50%",
                  background: C.cream, border: `2px solid ${C.border}`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 13, fontWeight: 800, color: C.muted, flexShrink: 0,
                }}>{idx + 1}</div>
                <div style={{ flex: 1 }}>
                  <p style={{ margin: 0, fontSize: 14, color: C.ink, lineHeight: 1.8 }}>{step.text}</p>
                  {step.timer && (
                    <div style={{ marginTop: 10 }}>
                      <StepTimer seconds={step.timer} />
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
 
      {/* 贴士 */}
      {recipe.notes && (
        <div style={{
          background: "linear-gradient(135deg, #fffbea, #fff8d6)",
          border: `1.5px solid ${C.goldLight}`,
          borderRadius: 14, padding: "14px 18px",
          display: "flex", gap: 10, alignItems: "flex-start",
        }}>
          <span style={{ fontSize: 20 }}>💡</span>
          <p style={{ margin: 0, fontSize: 13, color: C.ink, lineHeight: 1.7 }}>{recipe.notes}</p>
        </div>
      )}
    </div>
  );
}
 
// ─── 主应用 ───────────────────────────────────────────────────────────────────
export default function App() {
  const [recipes, setRecipes] = useState(() => loadRecipes());
  const [view, setView] = useState("list");       // "list" | "detail" | "form"
  const [selectedId, setSelectedId] = useState(null);
  const [editingRecipe, setEditingRecipe] = useState(null);
  const [search, setSearch] = useState("");
  const [activeTag, setActiveTag] = useState("全部");
 
  const [importMsg, setImportMsg] = useState("");
 
  // 每次 recipes 变化自动保存
  useEffect(() => {
    saveRecipes(recipes);
  }, [recipes]);
 
  function handleExport() {
    exportRecipes(recipes);
  }
 
  function handleImport(e) {
    const file = e.target.files[0];
    if (!file) return;
    importRecipes(
      file,
      (data) => {
        setRecipes(data);
        setImportMsg(`✅ 成功导入 ${data.length} 道菜谱！`);
        setTimeout(() => setImportMsg(""), 3000);
      },
      (err) => {
        setImportMsg(`❌ ${err}`);
        setTimeout(() => setImportMsg(""), 3000);
      }
    );
    e.target.value = "";
  }
 
  const tags = ["全部", ...Array.from(new Set(recipes.map((r) => r.tag)))];
 
  const filtered = recipes.filter((r) => {
    const matchTag = activeTag === "全部" || r.tag === activeTag;
    const matchSearch =
      r.name.includes(search) ||
      r.ingredients.some((i) => i.name.includes(search));
    return matchTag && matchSearch;
  });
 
  function handleSave(recipe) {
    if (recipes.find((r) => r.id === recipe.id)) {
      setRecipes((prev) => prev.map((r) => (r.id === recipe.id ? recipe : r)));
    } else {
      setRecipes((prev) => [...prev, recipe]);
    }
    setView("list");
    setEditingRecipe(null);
  }
 
  function handleDelete() {
    setRecipes((prev) => prev.filter((r) => r.id !== selectedId));
    setSelectedId(null);
    setView("list");
  }
 
  const selectedRecipe = recipes.find((r) => r.id === selectedId);
 
  // ── 详情页 ──
  if (view === "detail" && selectedRecipe) {
    return (
      <div style={{ minHeight: "100vh", background: C.parchment, fontFamily: "'Noto Sans SC', sans-serif" }}>
        <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;600;700&family=Noto+Serif+SC:wght@700;900&display=swap" rel="stylesheet" />
        <RecipeDetail
          recipe={selectedRecipe}
          onBack={() => setView("list")}
          onEdit={() => { setEditingRecipe(selectedRecipe); setView("form"); }}
          onDelete={handleDelete}
        />
      </div>
    );
  }
 
  // ── 列表页 ──
  return (
    <div style={{ minHeight: "100vh", background: C.parchment, fontFamily: "'Noto Sans SC', sans-serif" }}>
      <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;600;700&family=Noto+Serif+SC:wght@700;900&display=swap" rel="stylesheet" />
 
      {/* 新建/编辑表单浮层 */}
      {view === "form" && (
        <RecipeForm
          initial={editingRecipe}
          onSave={handleSave}
          onCancel={() => { setView("list"); setEditingRecipe(null); }}
        />
      )}
 
      {/* 顶部 */}
      <div style={{
        background: `linear-gradient(160deg, #1a1208 0%, #3d2408 100%)`,
        padding: "24px 24px 28px", position: "relative", overflow: "hidden",
      }}>
        <div style={{
          position: "absolute", top: -30, right: -30,
          fontSize: 160, opacity: 0.06, userSelect: "none", lineHeight: 1,
        }}>🍳</div>
        <h1 style={{
          margin: "0 0 4px", color: C.goldLight,
          fontFamily: "'Noto Serif SC', serif", fontSize: 26, fontWeight: 900, letterSpacing: 2,
        }}>📖 我的菜谱本</h1>
        <p style={{ margin: "0 0 12px", color: C.muted, fontSize: 13 }}>
          {recipes.length} 道收藏 · 数据本地保存
        </p>
        {/* 导出/导入 */}
        <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
          <button onClick={handleExport} style={{
            padding: "7px 16px",
            background: "rgba(255,255,255,0.12)",
            border: "1.5px solid rgba(255,255,255,0.2)",
            borderRadius: 10, color: C.white,
            fontSize: 13, fontWeight: 600, cursor: "pointer",
          }}>📤 导出备份</button>
          <label style={{
            padding: "7px 16px",
            background: "rgba(255,255,255,0.12)",
            border: "1.5px solid rgba(255,255,255,0.2)",
            borderRadius: 10, color: C.white,
            fontSize: 13, fontWeight: 600, cursor: "pointer",
          }}>
            📥 导入备份
            <input type="file" accept=".json" onChange={handleImport}
              style={{ display: "none" }} />
          </label>
        </div>
        {importMsg && (
          <div style={{
            background: importMsg.startsWith("✅") ? "rgba(74,124,89,0.3)" : "rgba(192,57,43,0.3)",
            border: `1px solid ${importMsg.startsWith("✅") ? C.herbLight : C.red}`,
            borderRadius: 10, padding: "8px 14px",
            color: C.white, fontSize: 13, marginBottom: 10,
          }}>{importMsg}</div>
        )}
        <div style={{ position: "relative" }}>
          <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", fontSize: 15, color: C.muted }}>🔎</span>
          <input value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="搜索菜名或食材…"
            style={{
              width: "100%", padding: "11px 14px 11px 40px",
              background: "rgba(255,255,255,0.1)",
              border: "1.5px solid rgba(255,255,255,0.15)",
              borderRadius: 12, color: C.white, fontSize: 14,
              outline: "none", boxSizing: "border-box",
            }} />
        </div>
      </div>
 
      {/* 新建按钮 + 标签筛选 */}
      <div style={{ padding: "14px 16px 0", display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <button onClick={() => { setEditingRecipe(null); setView("form"); }} style={{
          padding: "9px 20px",
          background: `linear-gradient(135deg, ${C.spice}, ${C.spiceLight})`,
          color: C.white, border: "none", borderRadius: 12,
          fontSize: 14, fontWeight: 700, cursor: "pointer", flexShrink: 0,
        }}>＋ 新建菜谱</button>
        <div style={{ display: "flex", gap: 8, overflowX: "auto" }}>
          {tags.map((tag) => (
            <button key={tag} onClick={() => setActiveTag(tag)} style={{
              flexShrink: 0, padding: "7px 16px",
              background: activeTag === tag ? C.ink : C.cream,
              color: activeTag === tag ? C.goldLight : C.muted,
              border: `1.5px solid ${activeTag === tag ? C.ink : C.border}`,
              borderRadius: 20, fontSize: 12, fontWeight: 600, cursor: "pointer",
              transition: "all 0.2s",
            }}>{tag}</button>
          ))}
        </div>
      </div>
 
      {/* 菜谱列表 */}
      <div style={{ padding: "16px 16px 80px", display: "flex", flexDirection: "column", gap: 12 }}>
        {filtered.length === 0 ? (
          <div style={{ textAlign: "center", padding: "60px 0", color: C.muted }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>🍽️</div>
            <p style={{ fontSize: 14 }}>
              {search ? `没有找到"${search}"相关菜谱` : "还没有菜谱，点击「新建菜谱」开始吧！"}
            </p>
          </div>
        ) : (
          filtered.map((recipe) => {
            const totalTimer = recipe.steps.reduce((a, s) => a + (s.timer || 0), 0);
            return (
              <div key={recipe.id}
                onClick={() => { setSelectedId(recipe.id); setView("detail"); }}
                style={{
                  background: C.white, border: `1.5px solid ${C.border}`,
                  borderRadius: 18, padding: "16px 18px",
                  cursor: "pointer", display: "flex", gap: 14, alignItems: "center",
                  boxShadow: `0 2px 10px ${C.shadow}`,
                  transition: "transform 0.15s, box-shadow 0.15s",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "translateY(-2px)";
                  e.currentTarget.style.boxShadow = `0 8px 24px ${C.shadow}`;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "";
                  e.currentTarget.style.boxShadow = `0 2px 10px ${C.shadow}`;
                }}
              >
                <div style={{
                  width: 56, height: 56, borderRadius: 14,
                  background: C.cream, display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 30, flexShrink: 0, border: `1.5px solid ${C.border}`,
                }}>{recipe.emoji}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontSize: 16, fontWeight: 700, color: C.ink,
                    fontFamily: "'Noto Serif SC', serif", marginBottom: 4,
                  }}>{recipe.name}</div>
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                    <span style={{ fontSize: 11, color: C.muted }}>👥 {recipe.baseServings} 人份</span>
                    <span style={{ fontSize: 11, color: C.muted }}>🥘 {recipe.ingredients.length} 种食材</span>
                    {totalTimer > 0 && (
                      <span style={{ fontSize: 11, color: C.muted }}>⏱ {fmtTime(totalTimer)}</span>
                    )}
                  </div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
                  <span style={{
                    background: C.cream, color: C.muted, borderRadius: 10,
                    padding: "3px 10px", fontSize: 11, fontWeight: 600,
                    border: `1px solid ${C.border}`,
                  }}>{recipe.tag}</span>
                  <span style={{ color: C.spice, fontSize: 18 }}>›</span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}