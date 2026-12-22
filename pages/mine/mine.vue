<template>
  <view class="page">
    <view class="intro-card">
      <view class="intro-icon">
        <uni-icons type="locked" size="24" :color="THEME.primary" />
      </view>
      <view class="intro-main">
        <text class="intro-title">本地账本</text>
        <text class="intro-desc">数据只保存在本机应用私有目录，不上传、不联网。</text>
      </view>
    </view>

    <view class="card">
      <view class="card-head">
        <text class="card-title">黑名单关键词</text>
        <text v-if="keywordList.length" class="card-count">{{ keywordList.length }} 个</text>
      </view>
      <text class="card-desc">预留给后续导入功能，当前不影响手动记账。</text>
      <view class="keyword-row">
        <input
          v-model="keywordInput"
          class="keyword-input"
          type="text"
          maxlength="20"
          placeholder="输入关键词"
          placeholder-style="color:#B6A28E"
          confirm-type="done"
          @confirm="addKeyword"
        />
        <view class="add-keyword-btn" @click="addKeyword">
          <uni-icons type="plusempty" size="16" color="#FFFFFF" />
          <text class="add-keyword-text">添加</text>
        </view>
      </view>
      <view v-if="keywordList.length" class="keyword-list">
        <view v-for="item in keywordList" :key="item.id" class="keyword-chip">
          <text class="keyword-text">{{ item.keyword }}</text>
          <view class="keyword-remove" @click="removeKeyword(item)">
            <uni-icons type="closeempty" size="14" :color="THEME.muted" />
          </view>
        </view>
      </view>
      <text v-else-if="loaded" class="empty-line">暂时没有黑名单关键词</text>
    </view>

    <view class="card">
      <view class="card-head">
        <text class="card-title">导入日志</text>
      </view>
      <text class="card-desc">导入功能暂未开放，当前不会生成导入记录。</text>
      <view v-if="logList.length" class="log-list">
        <view v-for="log in logList" :key="log.id" class="log-item">
          <view class="log-top">
            <text class="log-source">{{ log.source || '未知来源' }}</text>
            <text class="log-time">{{ formatDateTime(log.importTime) }}</text>
          </view>
          <text class="log-meta">
            共 {{ log.totalRow }} 行 · 成功 {{ log.successRow }} · 跳过 {{ log.skipRow }} · 重复 {{ log.dupRow }}
          </text>
        </view>
      </view>
      <text v-else-if="loaded" class="empty-line">暂无导入记录</text>
    </view>

    <view class="card">
      <view class="card-head">
        <text class="card-title">使用帮助</text>
      </view>
      <view class="help-list">
        <view v-for="(tip, index) in HELP_TIPS" :key="index" class="help-item">
          <text class="help-index">{{ index + 1 }}</text>
          <text class="help-text">{{ tip }}</text>
        </view>
      </view>
    </view>

    <view class="danger-card">
      <view class="danger-head">
        <view class="danger-icon">
          <uni-icons type="trash" size="22" :color="THEME.expense" />
        </view>
        <view class="danger-main">
          <text class="danger-title">清空账本</text>
          <text class="danger-desc">删除全部账单记录，分类、关键词和设置保留，操作不可恢复。</text>
        </view>
      </view>
      <button class="danger-btn" @click="confirmClear">清空所有账单</button>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import {
  THEME,
  HELP_TIPS,
  initDatabase,
  getBlackKeywords,
  addBlackKeyword,
  deleteBlackKeyword,
  getImportLogs,
  clearAllBills,
  formatDateTime
} from '@/utils.js';

const keywordList = ref([]);
const keywordInput = ref('');
const logList = ref([]);
const loaded = ref(false);
const adding = ref(false);

async function loadData() {
  try {
    await initDatabase();
  } catch (e) {
    return;
  }
  try {
    keywordList.value = await getBlackKeywords();
    logList.value = await getImportLogs();
    loaded.value = true;
  } catch (e) {
    uni.showToast({ title: '读取数据失败', icon: 'none' });
  }
}

onShow(() => {
  loadData();
});

async function addKeyword() {
  if (adding.value) return;
  const value = keywordInput.value.trim();
  if (!value) {
    uni.showToast({ title: '请输入关键词', icon: 'none' });
    return;
  }
  adding.value = true;
  try {
    await addBlackKeyword(value);
    keywordInput.value = '';
    keywordList.value = await getBlackKeywords();
    uni.showToast({ title: '已添加', icon: 'none' });
  } catch (error) {
    uni.showToast({ title: error.message || '添加失败', icon: 'none' });
  } finally {
    adding.value = false;
  }
}

async function removeKeyword(item) {
  try {
    await deleteBlackKeyword(item.id);
    keywordList.value = await getBlackKeywords();
    uni.showToast({ title: '已删除', icon: 'none' });
  } catch (error) {
    uni.showToast({ title: error.message || '删除失败', icon: 'none' });
  }
}

async function clearLedgerNow() {
  try {
    await clearAllBills();
    uni.showToast({ title: '账本已清空', icon: 'none' });
  } catch (error) {
    uni.showToast({ title: error.message || '清空失败', icon: 'none' });
  }
}

function confirmClear() {
  uni.showModal({
    title: '清空账本',
    content: '将删除全部账单记录，分类、关键词和设置会保留。',
    confirmText: '继续',
    confirmColor: THEME.expense,
    success: (first) => {
      if (!first.confirm) return;
      uni.showModal({
        title: '再次确认',
        content: '清空后所有账单都无法恢复，确定继续吗？',
        confirmText: '清空',
        confirmColor: THEME.expense,
        success: (second) => {
          if (second.confirm) clearLedgerNow();
        }
      });
    }
  });
}
</script>

<style scoped>
.page {
  min-height: 100vh;
  padding: 24rpx 28rpx 80rpx;
}

.intro-card {
  display: flex;
  align-items: center;
  padding: 28rpx;
  border-radius: 32rpx;
  background: var(--color-card);
}

.intro-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 80rpx;
  height: 80rpx;
  margin-right: 20rpx;
  border-radius: 26rpx;
  background: rgba(245, 166, 91, 0.18);
}

.intro-main {
  flex: 1;
  min-width: 0;
}

.intro-title {
  display: block;
  font-size: 30rpx;
  font-weight: 600;
  color: var(--color-text);
}

.intro-desc {
  display: block;
  margin-top: 6rpx;
  font-size: 24rpx;
  line-height: 1.5;
  color: var(--color-muted);
}

.card {
  margin-top: 24rpx;
  padding: 28rpx;
  border-radius: 32rpx;
  background: var(--color-card);
}

.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.card-title {
  font-size: 30rpx;
  font-weight: 600;
  color: var(--color-text);
}

.card-count {
  font-size: 22rpx;
  color: var(--color-muted);
}

.card-desc {
  display: block;
  margin-top: 8rpx;
  font-size: 24rpx;
  line-height: 1.6;
  color: var(--color-muted);
}

.keyword-row {
  display: flex;
  align-items: center;
  margin-top: 22rpx;
}

.keyword-input {
  flex: 1;
  min-width: 0;
  height: 80rpx;
  padding: 0 22rpx;
  border-radius: 20rpx;
  background: var(--color-bg);
  font-size: 26rpx;
  color: var(--color-text);
}

.add-keyword-btn {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  height: 80rpx;
  margin-left: 16rpx;
  padding: 0 24rpx;
  border-radius: 20rpx;
  background: var(--color-primary);
  color: #FFFFFF;
}

.add-keyword-text {
  margin-left: 6rpx;
  font-size: 26rpx;
  font-weight: 600;
}

.keyword-list {
  display: flex;
  flex-wrap: wrap;
  margin: 18rpx -8rpx 0;
}

.keyword-chip {
  display: flex;
  align-items: center;
  height: 60rpx;
  margin: 0 8rpx 14rpx;
  padding: 0 8rpx 0 20rpx;
  border-radius: 30rpx;
  background: var(--color-bg);
}

.keyword-text {
  font-size: 25rpx;
  color: var(--color-text);
}

.keyword-remove {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44rpx;
  height: 44rpx;
  margin-left: 4rpx;
}

.empty-line {
  display: block;
  margin-top: 20rpx;
  font-size: 24rpx;
  color: var(--color-muted);
}

.log-item {
  margin-top: 18rpx;
  padding: 20rpx;
  border-radius: 24rpx;
  background: var(--color-bg);
}

.log-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.log-source {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: 26rpx;
  font-weight: 600;
  color: var(--color-text);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.log-time {
  flex-shrink: 0;
  margin-left: 16rpx;
  font-size: 22rpx;
  color: var(--color-muted);
}

.log-meta {
  display: block;
  margin-top: 8rpx;
  font-size: 22rpx;
  line-height: 1.5;
  color: var(--color-muted);
}

.help-list {
  margin-top: 14rpx;
}

.help-item {
  display: flex;
  align-items: flex-start;
  padding: 10rpx 0;
}

.help-index {
  flex-shrink: 0;
  width: 36rpx;
  height: 36rpx;
  margin-top: 2rpx;
  margin-right: 14rpx;
  border-radius: 18rpx;
  background: rgba(245, 166, 91, 0.18);
  font-size: 20rpx;
  line-height: 36rpx;
  text-align: center;
  color: var(--color-primary);
}

.help-text {
  flex: 1;
  min-width: 0;
  font-size: 24rpx;
  line-height: 1.7;
  color: var(--color-text);
}

.danger-card {
  margin-top: 24rpx;
  padding: 28rpx;
  border-radius: 32rpx;
  background: var(--color-card);
}

.danger-head {
  display: flex;
  align-items: flex-start;
}

.danger-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 72rpx;
  height: 72rpx;
  margin-right: 18rpx;
  border-radius: 22rpx;
  background: rgba(217, 133, 119, 0.16);
}

.danger-main {
  flex: 1;
  min-width: 0;
}

.danger-title {
  display: block;
  font-size: 30rpx;
  font-weight: 600;
  color: var(--color-text);
}

.danger-desc {
  display: block;
  margin-top: 6rpx;
  font-size: 24rpx;
  line-height: 1.5;
  color: var(--color-muted);
}

.danger-btn {
  width: 100%;
  height: 84rpx;
  margin: 24rpx 0 0;
  padding: 0;
  border-radius: 24rpx;
  background: var(--color-expense);
  color: #FFFFFF;
  font-size: 28rpx;
  font-weight: 600;
  line-height: 84rpx;
}
</style>
