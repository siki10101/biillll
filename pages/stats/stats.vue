<template>
  <view class="page">
    <view class="mode-tabs">
      <view
        v-for="option in PERIOD_OPTIONS"
        :key="option.value"
        class="mode-item"
        :class="{ active: mode === option.value }"
        @click="switchMode(option.value)"
      >
        {{ option.label }}
      </view>
    </view>

    <view v-if="mode !== 'custom'" class="range-bar">
      <view class="range-arrow" @click="changePeriod(-1)">
        <uni-icons type="left" size="18" :color="THEME.primary" />
      </view>
      <text class="range-label">{{ currentRange.label }}</text>
      <view class="range-arrow" @click="changePeriod(1)">
        <uni-icons type="right" size="18" :color="THEME.primary" />
      </view>
    </view>
    <view v-else class="custom-range">
      <picker mode="date" :value="customStart" class="date-picker" @change="onStartDateChange">
        <view class="date-box">
          <text class="date-label">开始</text>
          <text class="date-value">{{ customStart }}</text>
        </view>
      </picker>
      <text class="date-sep">至</text>
      <picker mode="date" :value="customEnd" class="date-picker" @change="onEndDateChange">
        <view class="date-box">
          <text class="date-label">结束</text>
          <text class="date-value">{{ customEnd }}</text>
        </view>
      </picker>
    </view>

    <view class="summary-card">
      <text class="summary-label">结余</text>
      <text class="summary-balance" :class="{ negative: stats.balance < 0 }">
        {{ formatMoney(stats.balance) }}
      </text>
      <view class="summary-divider"></view>
      <view class="summary-items">
        <view class="summary-item">
          <view class="summary-head">
            <view class="dot income"></view>
            <text class="summary-name">收入</text>
          </view>
          <text class="summary-value income">{{ formatMoney(stats.income) }}</text>
        </view>
        <view class="summary-item">
          <view class="summary-head">
            <view class="dot expense"></view>
            <text class="summary-name">支出</text>
          </view>
          <text class="summary-value expense">{{ formatMoney(stats.expense) }}</text>
        </view>
      </view>
    </view>

    <view class="chart-card">
      <view class="chart-head">
        <text class="chart-title">支出构成</text>
        <text class="chart-total">共 {{ formatMoney(stats.expense) }}</text>
      </view>

      <view v-if="stats.pieRows.length" class="chart-box">
        <qiun-data-charts
          :key="chartKey"
          type="pie"
          :background="THEME.surface"
          :chartData="stats.chartData"
          :opts="PIE_OPTIONS"
          :animation="false"
          :canvas2d="false"
          :ontouch="false"
          :ontap="false"
        />
      </view>
      <view v-else class="chart-empty">
        <uni-icons type="wallet" size="36" :color="THEME.muted" />
        <text class="chart-empty-text">这段时间还没有支出</text>
      </view>

      <view v-if="stats.pieRows.length" class="legend">
        <view v-for="row in stats.pieRows" :key="row.name" class="legend-row">
          <view class="legend-left">
            <view class="legend-dot" :style="{ backgroundColor: row.color }"></view>
            <text class="legend-name">{{ row.name }}</text>
          </view>
          <view class="legend-right">
            <text class="legend-amount">{{ formatMoney(row.amount) }}</text>
            <text class="legend-percent">{{ row.percent }}%</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import {
  THEME,
  PERIOD_OPTIONS,
  PIE_OPTIONS,
  initDatabase,
  queryStats,
  getPeriodRange,
  shiftPeriod,
  formatDate,
  formatMoney
} from '@/utils.js';

const now = Date.now();
const mode = ref('month');
const anchor = ref(now);
const customStart = ref(formatDate(getPeriodRange('month', now).start));
const customEnd = ref(formatDate(now));
const stats = ref({
  income: 0,
  expense: 0,
  balance: 0,
  pieRows: [],
  chartData: { series: [{ data: [] }] }
});
const chartKey = ref(0);

const currentRange = computed(() =>
  getPeriodRange(mode.value, anchor.value, customStart.value, customEnd.value)
);

async function loadStats() {
  try {
    await initDatabase();
  } catch (e) {
    return;
  }
  try {
    const range = currentRange.value;
    stats.value = await queryStats(range.start, range.end);
    chartKey.value += 1;
  } catch (e) {
    uni.showToast({ title: '读取统计失败', icon: 'none' });
  }
}

onShow(() => {
  loadStats();
});

function switchMode(value) {
  if (mode.value === value) return;
  mode.value = value;
  if (value !== 'custom') anchor.value = Date.now();
  loadStats();
}

function changePeriod(step) {
  if (mode.value === 'custom') return;
  anchor.value = shiftPeriod(mode.value, anchor.value, step);
  loadStats();
}

function onStartDateChange(event) {
  customStart.value = event.detail.value;
  if (customStart.value > customEnd.value) customEnd.value = customStart.value;
  loadStats();
}

function onEndDateChange(event) {
  customEnd.value = event.detail.value;
  if (customEnd.value < customStart.value) customStart.value = customEnd.value;
  loadStats();
}
</script>

<style scoped>
.page {
  min-height: 100vh;
  padding: 24rpx 28rpx 80rpx;
}

.mode-tabs {
  display: flex;
  padding: 8rpx;
  border-radius: 28rpx;
  background: var(--color-card);
}

.mode-item {
  flex: 1;
  height: 68rpx;
  border-radius: 20rpx;
  font-size: 24rpx;
  line-height: 68rpx;
  text-align: center;
  color: var(--color-muted);
}

.mode-item.active {
  background: #FFFFFF;
  font-weight: 600;
  color: var(--color-text);
}

.range-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 20rpx;
  padding: 10rpx 12rpx;
  border-radius: 24rpx;
  background: var(--color-surface);
}

.range-arrow {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64rpx;
  height: 64rpx;
}

.range-label {
  flex: 1;
  text-align: center;
  font-size: 28rpx;
  font-weight: 600;
  color: var(--color-text);
}

.custom-range {
  display: flex;
  align-items: center;
  margin-top: 20rpx;
}

.date-picker {
  flex: 1;
  min-width: 0;
}

.date-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 84rpx;
  padding: 0 20rpx;
  border-radius: 24rpx;
  background: var(--color-surface);
}

.date-label {
  flex-shrink: 0;
  margin-right: 8rpx;
  font-size: 22rpx;
  color: var(--color-muted);
}

.date-value {
  font-size: 24rpx;
  color: var(--color-text);
  white-space: nowrap;
}

.date-sep {
  flex-shrink: 0;
  margin: 0 12rpx;
  font-size: 24rpx;
  color: var(--color-muted);
}

.summary-card {
  margin-top: 24rpx;
  padding: 32rpx;
  border-radius: 32rpx;
  background: var(--color-card);
}

.summary-label {
  display: block;
  font-size: 24rpx;
  color: var(--color-muted);
}

.summary-balance {
  display: block;
  margin-top: 6rpx;
  font-size: 60rpx;
  font-weight: 700;
  line-height: 1.25;
  color: var(--color-text);
}

.summary-balance.negative {
  color: var(--color-expense);
}

.summary-divider {
  height: 2rpx;
  margin: 28rpx 0 24rpx;
  background: rgba(74, 56, 43, 0.1);
}

.summary-items {
  display: flex;
}

.summary-item {
  flex: 1;
  min-width: 0;
}

.summary-item + .summary-item {
  margin-left: 24rpx;
  padding-left: 24rpx;
  border-left: 2rpx solid rgba(74, 56, 43, 0.1);
}

.summary-head {
  display: flex;
  align-items: center;
}

.dot {
  flex-shrink: 0;
  width: 14rpx;
  height: 14rpx;
  margin-right: 10rpx;
  border-radius: 7rpx;
}

.dot.income {
  background: var(--color-income);
}

.dot.expense {
  background: var(--color-expense);
}

.summary-name {
  font-size: 24rpx;
  color: var(--color-muted);
}

.summary-value {
  display: block;
  margin-top: 8rpx;
  font-size: 34rpx;
  font-weight: 600;
}

.summary-value.income {
  color: var(--color-income);
}

.summary-value.expense {
  color: var(--color-expense);
}

.chart-card {
  margin-top: 24rpx;
  padding: 28rpx;
  border-radius: 32rpx;
  background: var(--color-card);
}

.chart-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.chart-title {
  font-size: 30rpx;
  font-weight: 600;
  color: var(--color-text);
}

.chart-total {
  font-size: 24rpx;
  color: var(--color-muted);
}

.chart-box {
  width: 100%;
  height: 460rpx;
  margin-top: 18rpx;
  overflow: hidden;
  border-radius: 24rpx;
  background: var(--color-surface);
}

.chart-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 360rpx;
  margin-top: 18rpx;
  border-radius: 24rpx;
  background: var(--color-surface);
}

.chart-empty-text {
  margin-top: 16rpx;
  font-size: 24rpx;
  color: var(--color-muted);
}

.legend {
  margin-top: 12rpx;
}

.legend-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16rpx 4rpx;
}

.legend-row + .legend-row {
  border-top: 2rpx solid rgba(74, 56, 43, 0.08);
}

.legend-left {
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
}

.legend-dot {
  flex-shrink: 0;
  width: 16rpx;
  height: 16rpx;
  margin-right: 12rpx;
  border-radius: 8rpx;
}

.legend-name {
  overflow: hidden;
  font-size: 26rpx;
  color: var(--color-text);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.legend-right {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  margin-left: 16rpx;
}

.legend-amount {
  font-size: 24rpx;
  color: var(--color-text);
}

.legend-percent {
  width: 96rpx;
  text-align: right;
  font-size: 22rpx;
  color: var(--color-muted);
}
</style>
