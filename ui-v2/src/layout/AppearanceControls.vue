<script setup>
import { onMounted, ref } from 'vue'
import {
  accentPresets,
  applyAccentColor,
  applyAtmosphere,
  applyDensity,
  applyTheme,
  atmospherePresets,
  defaultAccent,
  defaultAtmosphere,
  defaultDensity,
  defaultTheme,
  densityPresets,
  readAccentColor,
  readAtmosphere,
  readDensity,
  readTheme,
  saveAccentColor,
  saveAtmosphere,
  saveDensity,
  saveTheme,
  themePresets,
} from './appearance.js'

const dialog = ref(null)
const accent = ref(defaultAccent)
const theme = ref(defaultTheme)
const density = ref(defaultDensity)
const atmosphere = ref(defaultAtmosphere)
const status = ref('')

onMounted(() => {
  accent.value = readAccentColor()
  applyAccentColor(accent.value)
  theme.value = applyTheme(readTheme())
  density.value = applyDensity(readDensity())
  atmosphere.value = applyAtmosphere(readAtmosphere())
})

function open() {
  status.value = ''
  dialog.value.showModal()
}

function choose(value) {
  const result = saveAccentColor(value)
  accent.value = result.color
  applyAccentColor(result.color)
  status.value = result.saved ? '已保存，刷新后自动恢复。' : '本次打开已生效，但浏览器拒绝本地保存。'
}
function chooseTheme(value) {
  const result = saveTheme(value)
  theme.value = applyTheme(result.value)
  status.value = result.saved ? '主题已保存，刷新后自动恢复。' : '主题已生效，但浏览器拒绝本地保存。'
}
function chooseDensity(value) {
  const result = saveDensity(value)
  density.value = applyDensity(result.value)
  status.value = result.saved ? '界面密度已保存，刷新后自动恢复。' : '界面密度已生效，但浏览器拒绝本地保存。'
}
function chooseAtmosphere(value) {
  const result = saveAtmosphere(value)
  atmosphere.value = applyAtmosphere(result.value)
  status.value = result.saved ? '背景氛围已保存，刷新后自动恢复。' : '背景氛围已生效，但浏览器拒绝本地保存。'
}
function resetAppearance() {
  choose(defaultAccent)
  chooseTheme(defaultTheme)
  chooseDensity(defaultDensity)
  chooseAtmosphere(defaultAtmosphere)
  status.value = '已恢复默认外观。'
}
</script>

<template>
  <div class="appearance-controls">
    <button type="button" aria-haspopup="dialog" @click="open">外观</button>
    <dialog ref="dialog" class="appearance-dialog" aria-labelledby="appearance-title" @click.self="dialog.close()">
      <header class="appearance-header">
        <h2 id="appearance-title">外观</h2>
        <button type="button" autofocus @click="dialog.close()">关闭</button>
      </header>
      <p class="appearance-hint">选择主题强调色、背景主题、背景氛围和界面密度；整套配色与图表色会一起切换，并保存在当前浏览器。</p>
      <div class="swatch-grid" role="group" aria-label="预设强调色">
        <button v-for="item in accentPresets" :key="item.value" type="button" class="swatch-button"
          :aria-label="item.name" :aria-pressed="accent === item.value" :title="item.name" @click="choose(item.value)">
          <span class="swatch" :style="{ background: item.value }" aria-hidden="true"></span>
          <span>{{ item.name }}</span>
        </button>
      </div>
      <label class="color-field" for="accent-color">
        <span>主题强调色</span>
        <span class="color-value">{{ accent }}</span>
        <input id="accent-color" type="color" :value="accent" aria-label="主题强调色" @input="choose($event.target.value)">
      </label>
      <section class="appearance-section" aria-label="背景主题">
        <h3>背景主题</h3>
        <div class="choice-grid two">
          <button v-for="item in themePresets" :key="item.value" type="button" class="choice-button theme-choice"
            :aria-pressed="theme === item.value" :title="item.description" @click="chooseTheme(item.value)">
            <span class="theme-swatch" aria-hidden="true">
              <i v-for="(color, index) in item.swatches" :key="index" :style="{ background: color }"></i>
            </span>
            <b>{{ item.name }}</b><small>{{ item.description }}</small>
          </button>
        </div>
      </section>
      <section class="appearance-section" aria-label="背景氛围">
        <h3>背景氛围</h3>
        <div class="choice-grid two">
          <button v-for="item in atmospherePresets" :key="item.value" type="button" class="choice-button"
            :aria-pressed="atmosphere === item.value" :title="item.description" @click="chooseAtmosphere(item.value)">
            <b>{{ item.name }}</b><small>{{ item.description }}</small>
          </button>
        </div>
      </section>
      <section class="appearance-section" aria-label="界面密度">
        <h3>界面密度</h3>
        <div class="choice-grid two">
          <button v-for="item in densityPresets" :key="item.value" type="button" class="choice-button"
            :aria-pressed="density === item.value" :title="item.description" @click="chooseDensity(item.value)">
            <b>{{ item.name }}</b><small>{{ item.description }}</small>
          </button>
        </div>
      </section>
      <footer class="appearance-footer">
        <button type="button" @click="resetAppearance">恢复默认</button>
        <p role="status" aria-live="polite" class="appearance-status">{{ status }}</p>
      </footer>
    </dialog>
  </div>
</template>

<style scoped>
.appearance-controls { display: contents; }
.appearance-dialog {
  width: min(28rem, calc(100vw - 2rem));
  max-height: calc(100dvh - 2rem);
  padding: 1rem;
  overflow: auto;
  color: var(--text);
  border: 1px solid var(--line);
  border-radius: .65rem;
  background: var(--background);
  box-shadow: 0 1rem 3rem rgb(0 0 0 / 45%);
}
.appearance-dialog::backdrop { background: rgb(0 0 0 / 62%); }
.appearance-header { display: flex; align-items: center; justify-content: space-between; gap: .75rem; }
.appearance-hint { margin: .5rem 0 .85rem; color: var(--muted); }
.swatch-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(4.4rem, 1fr)); gap: .45rem; }
.swatch-button { display: grid; justify-items: center; gap: .25rem; min-width: 0; padding: .5rem .25rem; font-size: .78rem; }
.swatch-button[aria-pressed=true] { border-color: var(--accent); color: var(--accent); }
.swatch { inline-size: 1.8rem; block-size: 1.8rem; border: 1px solid rgb(255 255 255 / 28%); border-radius: 50%; }
.color-field { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: .2rem .65rem; margin-top: .9rem; padding-top: .8rem; border-top: 1px solid var(--line); }
.color-value { color: var(--muted); font: .82rem/1.4 ui-monospace, Consolas, monospace; }
.color-field input { grid-column: 1 / -1; inline-size: 100%; block-size: 2.3rem; padding: .15rem; }
.appearance-section { margin-top: .9rem; padding-top: .8rem; border-top: 1px solid var(--line); }
.appearance-section h3 { margin: 0 0 .45rem; font-size: .88rem; }
.choice-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .45rem; }
.choice-grid.two { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.choice-button { display: grid; gap: .2rem; align-content: start; justify-items: start; padding: .55rem; text-align: start; }
.choice-button[aria-pressed=true] { border-color: var(--accent); color: var(--accent); background: color-mix(in srgb, var(--accent) 9%, var(--surface)); }
.choice-button b { font-size: .82rem; }
.choice-button small { color: var(--muted); font-size: .7rem; line-height: 1.4; }
.theme-choice { grid-template-columns: auto minmax(0, 1fr); align-items: center; column-gap: .5rem; }
.theme-choice small { grid-column: 1 / -1; }
.theme-swatch { display: inline-flex; gap: .15rem; align-items: center; }
.theme-swatch i { inline-size: .78rem; block-size: 1.2rem; border: 1px solid rgb(255 255 255 / 18%); border-radius: .18rem; }
.appearance-footer { display: grid; gap: .45rem; margin-top: .85rem; }
.appearance-footer button { justify-self: start; }
.appearance-status { min-height: 1.4em; margin: 0; color: var(--muted); font-size: .82rem; }
@media (max-width: 480px) {
  .choice-grid { grid-template-columns: 1fr; }
  .choice-grid.two { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .choice-button { min-height: 2.75rem; }
}
</style>
