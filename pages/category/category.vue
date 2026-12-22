<template>
  <view class="page">
    <view class="toolbar">
      <view class="type-switch">
        <view
          v-for="option in TYPE_OPTIONS"
          :key="option.value"
          class="type-item"
          :class="[option.value, { active: activeType === option.value }]"
          @click="activeType = option.value"
        >
          {{ option.label }}
        </view>
      </view>
      <view class="add-btn" @click="openAdd">
        <uni-icons type="plusempty" size="18" color="#FFFFFF" />
        <text class="add-text">新增</text>
      </view>
    </view>

    <view v-if="loaded" class="list-head">
      <text class="list-title">{{ activeType === 'income' ? '收入分类' : '支出分类' }}</text>
      <text class="list-count">共 {{ visibleCategories.length }} 个</text>
    </view>

    <view v-if="visibleCategories.length">
      <view v-for="category in visibleCategories" :key="category.id" class="cat-card">
        <view class="cat-badge" :class="category.type">{{ category.name.slice(0, 1) }}</view>
        <view class="cat-main">
          <text class="cat-name">{{ category.name }}</text>
          <text v-if="category.name === FALLBACK_CATEGORY" class="cat-tag">兜底分类</text>
        </view>
        <view v-if="category.name !== FALLBACK_CATEGORY" class="cat-actions">
          <view class="cat-action" @click="openRename(category)">
            <uni-icons type="compose" size="20" :color="THEME.muted" />
          </view>
          <view class="cat-action" @click="askDelete(category)">
            <uni-icons type="trash" size="20" :color="THEME.expense" />
          </view>
        </view>
      </view>
    </view>

    <view v-else-if="loaded" class="empty">
      <uni-icons type="folder-add" size="46" :color="THEME.primary" />
      <text class="empty-title">还没有分类</text>
      <text class="empty-desc">点右上角「新增」添加一个分类</text>
    </view>

    <!-- 新增 / 改名 -->
    <uni-popup
      ref="editorPopup"
      type="center"
      :animation="false"
      mask-background-color="rgba(74, 56, 43, 0.45)"
    >
      <view class="dialog">
        <text class="dialog-title">{{ editorTitle }}</text>
        <text class="dialog-desc">{{ editorDescription }}</text>
        <input
          v-model="editorName"
          class="editor-input"
          type="text"
          maxlength="12"
          placeholder="输入分类名称"
          placeholder-style="color:#C8B7A6"
          @confirm="saveEditor"
        />
        <view class="dialog-actions">
          <button class="btn ghost" @click="closeEditor">取消</button>
          <button class="btn primary" :disabled="saving" @click="saveEditor">
            {{ saving ? '保存中...' : '保存' }}
          </button>
        </view>
      </view>
    </uni-popup>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import {
  THEME,
  TYPE_OPTIONS,
  FALLBACK_CATEGORY,
  initDatabase,
  getCategories,
  addCategory,
  renameCategory,
  deleteCategory
} from '@/utils.js';

const categories = ref([]);
const activeType = ref('expense');
const loaded = ref(false);
const editorPopup = ref(null);
const editingId = ref(null);
const editorType = ref('expense');
const editorName = ref('');
const saving = ref(false);

const visibleCategories = computed(() =>
  categories.value.filter((category) => category.type === activeType.value)
);

const editorTitle = computed(() =>
  editingId.value ? '修改分类名称' : '新增分类'
);

const editorDescription = computed(() => {
  if (editingId.value) return '改名后，该分类下的账单会同步更新。';
  return `新分类将添加到「${editorType.value === 'income' ? '收入' : '支出'}」。`;
});

async function loadCategories() {
  try {
    await initDatabase();
  } catch (e) {
    return;
  }
  try {
    categories.value = await getCategories();
    loaded.value = true;
  } catch (e) {
    uni.showToast({ title: '读取分类失败', icon: 'none' });
  }
}

onShow(() => {
  loadCategories();
});

function openAdd() {
  if (!loaded.value) {
    uni.showToast({ title: '分类加载中，请稍后再试', icon: 'none' });
    return;
  }
  editingId.value = null;
  editorType.value = activeType.value;
  editorName.value = '';
  saving.value = false;
  editorPopup.value.open();
}

function openRename(category) {
  if (category.name === FALLBACK_CATEGORY) return;
  editingId.value = category.id;
  editorType.value = category.type;
  editorName.value = category.name;
  saving.value = false;
  editorPopup.value.open();
}

function closeEditor() {
  editorPopup.value.close();
}

async function saveEditor() {
  if (saving.value) return;
  const isEdit = Boolean(editingId.value);
  saving.value = true;
  try {
    if (isEdit) await renameCategory(editingId.value, editorName.value);
    else await addCategory(editorName.value, editorType.value);
  } catch (error) {
    uni.showToast({ title: error.message || '保存失败', icon: 'none' });
    return;
  } finally {
    saving.value = false;
  }
  closeEditor();
  uni.showToast({ title: isEdit ? '已修改' : '已新增', icon: 'none' });
  loadCategories();
}

async function removeCategory(category) {
  try {
    await deleteCategory(category.id);
    uni.showToast({ title: '已删除', icon: 'none' });
    loadCategories();
  } catch (error) {
    uni.showToast({ title: error.message || '删除失败', icon: 'none' });
  }
}

function askDelete(category) {
  if (category.name === FALLBACK_CATEGORY) return;
  uni.showModal({
    title: '删除分类',
    content: `删除「${category.name}」后，该分类下的账单会自动归入「其他」。`,
    confirmText: '删除',
    confirmColor: THEME.expense,
    success: (result) => {
      if (result.confirm) removeCategory(category);
    }
  });
}
</script>

<style scoped>
.page {
  min-height: 100vh;
  padding: 24rpx 28rpx 80rpx;
}

.toolbar {
  display: flex;
  align-items: center;
}

.type-switch {
  flex: 1;
  display: flex;
  padding: 8rpx;
  border-radius: 28rpx;
  background: var(--color-card);
}

.type-item {
  flex: 1;
  height: 76rpx;
  border-radius: 20rpx;
  font-size: 28rpx;
  line-height: 76rpx;
  text-align: center;
  color: var(--color-muted);
}

.type-item.active {
  background: #FFFFFF;
  font-weight: 600;
}

.type-item.active.expense {
  color: var(--color-expense);
}

.type-item.active.income {
  color: var(--color-income);
}

.add-btn {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  height: 76rpx;
  margin-left: 16rpx;
  padding: 0 26rpx;
  border-radius: 38rpx;
  background: var(--color-primary);
  color: #FFFFFF;
}

.add-text {
  margin-left: 8rpx;
  font-size: 26rpx;
  font-weight: 600;
}

.list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 28rpx 4rpx 16rpx;
}

.list-title {
  font-size: 26rpx;
  font-weight: 600;
  color: var(--color-text);
}

.list-count {
  font-size: 22rpx;
  color: var(--color-muted);
}

.cat-card {
  display: flex;
  align-items: center;
  margin-bottom: 20rpx;
  padding: 22rpx 24rpx;
  border-radius: 28rpx;
  background: var(--color-card);
}

.cat-badge {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 76rpx;
  height: 76rpx;
  margin-right: 20rpx;
  border-radius: 24rpx;
  font-size: 32rpx;
  font-weight: 700;
}

.cat-badge.expense {
  background: rgba(217, 133, 119, 0.16);
  color: var(--color-expense);
}

.cat-badge.income {
  background: rgba(127, 174, 138, 0.18);
  color: var(--color-income);
}

.cat-main {
  flex: 1;
  display: flex;
  align-items: center;
  min-width: 0;
}

.cat-name {
  min-width: 0;
  overflow: hidden;
  font-size: 30rpx;
  font-weight: 600;
  color: var(--color-text);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cat-tag {
  flex-shrink: 0;
  margin-left: 12rpx;
  padding: 4rpx 12rpx;
  border-radius: 16rpx;
  background: rgba(245, 166, 91, 0.18);
  font-size: 20rpx;
  line-height: 1.5;
  color: var(--color-primary);
}

.cat-actions {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  margin-left: 8rpx;
}

.cat-action {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64rpx;
  height: 64rpx;
}

.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 160rpx;
  text-align: center;
}

.empty-title {
  margin-top: 24rpx;
  font-size: 30rpx;
  color: var(--color-text);
}

.empty-desc {
  margin-top: 12rpx;
  font-size: 24rpx;
  color: var(--color-muted);
}

.dialog {
  width: 620rpx;
  padding: 40rpx 36rpx 32rpx;
  border-radius: 32rpx;
  background: var(--color-surface);
}

.dialog-title {
  display: block;
  font-size: 32rpx;
  font-weight: 600;
  text-align: center;
  color: var(--color-text);
}

.dialog-desc {
  display: block;
  margin-top: 12rpx;
  font-size: 24rpx;
  line-height: 1.6;
  text-align: center;
  color: var(--color-muted);
}

.editor-input {
  width: 100%;
  height: 88rpx;
  margin-top: 28rpx;
  padding: 0 24rpx;
  border-radius: 20rpx;
  background: var(--color-bg);
  font-size: 28rpx;
  color: var(--color-text);
}

.dialog-actions {
  display: flex;
  margin-top: 32rpx;
}

.btn {
  flex: 1;
  height: 88rpx;
  margin: 0;
  padding: 0;
  border-radius: 24rpx;
  font-size: 30rpx;
  font-weight: 600;
  line-height: 88rpx;
}

.btn + .btn {
  margin-left: 20rpx;
}

.btn.ghost {
  background: var(--color-bg);
  color: var(--color-text);
}

.btn.primary {
  background: var(--color-primary);
  color: #FFFFFF;
}
</style>
