<template>
  <view class="page">
    <view class="toolbar">
      <view class="search-box">
        <view class="search-icon" @click="loadBills">
          <uni-icons type="search" size="18" :color="THEME.muted" />
        </view>
        <input
          v-model="keyword"
          class="search-input"
          type="text"
          confirm-type="search"
          placeholder="搜索备注或分类"
          placeholder-style="color:#B6A28E"
          @confirm="loadBills"
        />
        <view v-if="keyword" class="search-clear" @click="clearKeyword">
          <uni-icons type="clear" size="18" :color="THEME.muted" />
        </view>
      </view>
      <view class="filter-btn" @click="openFilter">
        <uni-icons type="tune" size="20" :color="THEME.primary" />
        <text class="filter-text">筛选</text>
        <text v-if="filterCount" class="filter-count">{{ filterCount }}</text>
      </view>
    </view>

    <view v-if="filterCount" class="filter-summary">
      <text class="summary-text">{{ filterSummary }}</text>
      <view class="summary-clear" @click="clearFilters">
        <uni-icons type="closeempty" size="14" :color="THEME.muted" />
        <text class="summary-clear-text">清除</text>
      </view>
    </view>

    <view v-if="loaded" class="list-head">
      <text class="list-count">共 {{ bills.length }} 笔</text>
      <text v-if="bills.length" class="list-hint">点击账单可编辑</text>
    </view>

    <view v-if="bills.length">
      <view v-for="bill in bills" :key="bill.id" class="bill-card" @click="openEdit(bill)">
        <view class="bill-icon" :class="bill.type">
          <uni-icons
            :type="bill.type === 'income' ? 'arrow-down' : 'arrow-up'"
            size="18"
            :color="bill.type === 'income' ? THEME.income : THEME.expense"
          />
        </view>
        <view class="bill-info">
          <view class="bill-row">
            <text class="bill-category">{{ bill.category }}</text>
            <text class="bill-amount" :class="bill.type">
              {{ bill.type === 'income' ? '+' : '-' }}{{ formatMoney(bill.amount) }}
            </text>
          </view>
          <view class="bill-row bill-sub">
            <text class="bill-remark">{{ bill.remark || '无备注' }}</text>
            <text class="bill-time">{{ formatDateTime(bill.tradeTime) }}</text>
          </view>
        </view>
        <view class="bill-delete" @click.stop="openDelete(bill)">
          <uni-icons type="trash" size="18" :color="THEME.muted" />
        </view>
      </view>
    </view>

    <view v-else-if="loaded" class="empty">
      <uni-icons :type="hasQuery ? 'search' : 'wallet'" size="46" :color="THEME.primary" />
      <text class="empty-title">{{ hasQuery ? '没有找到符合条件的账单' : '还没有账单' }}</text>
      <text class="empty-desc">{{ hasQuery ? '换个关键词或筛选条件试试' : '点右下角「记一笔」开始记录' }}</text>
    </view>

    <view class="add-btn" @click="openAdd">
      <uni-icons type="plusempty" size="20" color="#FFFFFF" />
      <text class="add-text">记一笔</text>
    </view>

    <!-- 新增 / 编辑账单 -->
    <uni-popup
      ref="formPopup"
      type="bottom"
      :animation="false"
      background-color="#FFF9F2"
      border-radius="32rpx 32rpx 0 0"
      mask-background-color="rgba(74, 56, 43, 0.45)"
    >
      <view class="sheet">
        <view class="sheet-head">
          <text class="sheet-title">{{ form.id ? '编辑账单' : '记一笔' }}</text>
          <view class="sheet-close" @click="closeForm">
            <uni-icons type="closeempty" size="22" :color="THEME.muted" />
          </view>
        </view>

        <view class="sheet-body">
          <view class="type-switch">
            <view
              v-for="option in TYPE_OPTIONS"
              :key="option.value"
              class="type-item"
              :class="[option.value, { active: form.type === option.value }]"
              @click="setFormType(option.value)"
            >
              {{ option.label }}
            </view>
          </view>

          <view class="field-label">金额</view>
          <view class="amount-box" :class="form.type">
            <text class="currency">¥</text>
            <input
              v-model="form.amount"
              class="amount-input"
              :class="form.type"
              type="digit"
              maxlength="10"
              placeholder="0.00"
              placeholder-style="color:#C8B7A6"
            />
          </view>

          <view class="field-label">分类</view>
          <view class="chips">
            <view
              v-for="category in formCategories"
              :key="category.id"
              class="chip"
              :class="{ active: form.category === category.name }"
              @click="form.category = category.name"
            >
              {{ category.name }}
            </view>
          </view>

          <view class="field-label">时间</view>
          <view class="datetime-row">
            <picker mode="date" :value="form.date" class="date-picker" @change="onDateChange">
              <view class="picker-box">
                <text class="picker-label">日期</text>
                <text class="picker-value">{{ form.date }}</text>
              </view>
            </picker>
            <picker mode="time" :value="form.time" class="time-picker" @change="onTimeChange">
              <view class="picker-box">
                <text class="picker-label">时间</text>
                <text class="picker-value">{{ form.time }}</text>
              </view>
            </picker>
          </view>

          <view class="field-label">备注</view>
          <input
            v-model="form.remark"
            class="text-input"
            type="text"
            maxlength="60"
            placeholder="写点备注（选填）"
            placeholder-style="color:#C8B7A6"
          />
        </view>

        <view class="sheet-foot">
          <button class="btn ghost" @click="closeForm">取消</button>
          <button class="btn primary" :disabled="saving" @click="saveBill">
            {{ saving ? '保存中...' : '保存' }}
          </button>
        </view>
      </view>
    </uni-popup>

    <!-- 筛选 -->
    <uni-popup
      ref="filterPopup"
      type="bottom"
      :animation="false"
      background-color="#FFF9F2"
      border-radius="32rpx 32rpx 0 0"
      mask-background-color="rgba(74, 56, 43, 0.45)"
    >
      <view class="sheet">
        <view class="sheet-head">
          <text class="sheet-title">筛选账单</text>
          <view class="sheet-close" @click="closeFilter">
            <uni-icons type="closeempty" size="22" :color="THEME.muted" />
          </view>
        </view>

        <view class="sheet-body">
          <view class="field-label first">收支类型</view>
          <view class="chips">
            <view class="chip" :class="{ active: draft.type === '' }" @click="setDraftType('')">全部</view>
            <view
              v-for="option in TYPE_OPTIONS"
              :key="option.value"
              class="chip"
              :class="{ active: draft.type === option.value }"
              @click="setDraftType(option.value)"
            >
              {{ option.label }}
            </view>
          </view>

          <view class="field-label">分类</view>
          <view class="chips">
            <view class="chip" :class="{ active: draft.category === '' }" @click="draft.category = ''">
              全部分类
            </view>
            <view
              v-for="name in filterOptions"
              :key="name"
              class="chip"
              :class="{ active: draft.category === name }"
              @click="draft.category = name"
            >
              {{ name }}
            </view>
          </view>
        </view>

        <view class="sheet-foot">
          <button class="btn ghost" @click="resetFilters">重置</button>
          <button class="btn primary" @click="applyFilters">确定</button>
        </view>
      </view>
    </uni-popup>

    <!-- 删除确认 -->
    <uni-popup
      ref="deletePopup"
      type="center"
      :animation="false"
      mask-background-color="rgba(74, 56, 43, 0.45)"
    >
      <view class="dialog">
        <view class="dialog-icon">
          <uni-icons type="trash" size="28" :color="THEME.expense" />
        </view>
        <text class="dialog-title">删除账单</text>
        <text class="dialog-desc">
          确定删除这笔{{ deleting && deleting.type === 'income' ? '收入' : '支出' }}账单吗？删除后无法恢复。
        </text>
        <view class="dialog-actions">
          <button class="btn ghost" @click="closeDelete">取消</button>
          <button class="btn danger" :disabled="deletingBusy" @click="confirmDelete">
            {{ deletingBusy ? '删除中...' : '删除' }}
          </button>
        </view>
      </view>
    </uni-popup>
  </view>
</template>

<script setup>
import { ref, reactive, computed } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import {
  THEME,
  TYPE_OPTIONS,
  FALLBACK_CATEGORY,
  initDatabase,
  getCategories,
  getBills,
  addBill,
  updateBill,
  deleteBill,
  formatDate,
  formatTime,
  formatDateTime,
  formatMoney,
  centsToInput,
  yuanToCents,
  parseDateTime
} from '@/utils.js';

const bills = ref([]);
const categories = ref([]);
const loaded = ref(false);
const keyword = ref('');
const filterType = ref('');
const filterCategory = ref('');
const formPopup = ref(null);
const filterPopup = ref(null);
const deletePopup = ref(null);
const saving = ref(false);
const deleting = ref(null);
const deletingBusy = ref(false);

const form = reactive({
  id: null,
  type: 'expense',
  amount: '',
  category: '',
  remark: '',
  date: formatDate(),
  time: formatTime()
});

const draft = reactive({
  type: '',
  category: ''
});

const formCategories = computed(() =>
  categories.value.filter((category) => category.type === form.type)
);

const filterOptions = computed(() => {
  const list = draft.type
    ? categories.value.filter((category) => category.type === draft.type)
    : categories.value;
  return Array.from(new Set(list.map((category) => category.name)));
});

const filterCount = computed(
  () => (filterType.value ? 1 : 0) + (filterCategory.value ? 1 : 0)
);

const filterSummary = computed(() => {
  const parts = [];
  if (filterType.value) {
    const type = TYPE_OPTIONS.find((option) => option.value === filterType.value);
    if (type) parts.push(type.label);
  }
  if (filterCategory.value) parts.push(filterCategory.value);
  return parts.join(' · ');
});

const hasQuery = computed(() =>
  Boolean(keyword.value.trim() || filterType.value || filterCategory.value)
);

function firstCategoryName(type) {
  const category = categories.value.find((item) => item.type === type);
  return category ? category.name : FALLBACK_CATEGORY;
}

async function loadAll() {
  try {
    await initDatabase();
  } catch (e) {
    return;
  }
  try {
    categories.value = await getCategories();
    if (
      filterCategory.value &&
      !categories.value.some((category) => category.name === filterCategory.value)
    ) {
      filterCategory.value = '';
    }
    bills.value = await getBills({
      keyword: keyword.value,
      type: filterType.value,
      category: filterCategory.value
    });
    loaded.value = true;
  } catch (e) {
    uni.showToast({ title: '读取数据失败', icon: 'none' });
  }
}

async function loadBills() {
  try {
    bills.value = await getBills({
      keyword: keyword.value,
      type: filterType.value,
      category: filterCategory.value
    });
    loaded.value = true;
  } catch (e) {
    uni.showToast({ title: '读取账单失败', icon: 'none' });
  }
}

onShow(() => {
  loadAll();
});

function clearKeyword() {
  keyword.value = '';
  loadBills();
}

function openAdd() {
  if (!categories.value.length) {
    uni.showToast({ title: '分类加载中，请稍后再试', icon: 'none' });
    return;
  }
  const now = Date.now();
  form.id = null;
  form.type = 'expense';
  form.amount = '';
  form.remark = '';
  form.date = formatDate(now);
  form.time = formatTime(now);
  form.category = firstCategoryName('expense');
  saving.value = false;
  formPopup.value.open();
}

function openEdit(bill) {
  form.id = bill.id;
  form.type = bill.type;
  form.amount = centsToInput(bill.amount);
  form.remark = bill.remark || '';
  form.date = formatDate(bill.tradeTime);
  form.time = formatTime(bill.tradeTime);
  form.category = bill.category;
  if (!categories.value.some((item) => item.type === bill.type && item.name === bill.category)) {
    form.category = firstCategoryName(bill.type);
  }
  saving.value = false;
  formPopup.value.open();
}

function closeForm() {
  formPopup.value.close();
}

function setFormType(type) {
  if (form.type === type) return;
  form.type = type;
  if (!formCategories.value.some((category) => category.name === form.category)) {
    form.category = firstCategoryName(type);
  }
}

function onDateChange(event) {
  form.date = event.detail.value;
}

function onTimeChange(event) {
  form.time = event.detail.value;
}

async function saveBill() {
  if (saving.value) return;
  const amountText = String(form.amount).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(amountText) || Number(amountText) <= 0) {
    uni.showToast({ title: '请输入正确的金额', icon: 'none' });
    return;
  }
  if (!formCategories.value.some((category) => category.name === form.category)) {
    uni.showToast({ title: '请选择分类', icon: 'none' });
    return;
  }

  const isEdit = Boolean(form.id);
  const payload = {
    tradeTime: parseDateTime(form.date, form.time),
    amount: yuanToCents(amountText),
    type: form.type,
    category: form.category,
    remark: form.remark
  };

  saving.value = true;
  try {
    if (isEdit) await updateBill(form.id, payload);
    else await addBill(payload);
  } catch (error) {
    uni.showToast({ title: error.message || '保存失败', icon: 'none' });
    return;
  } finally {
    saving.value = false;
  }

  formPopup.value.close();
  uni.showToast({ title: isEdit ? '已修改' : '已记录', icon: 'none' });
  loadBills();
}

function openDelete(bill) {
  deleting.value = bill;
  deletePopup.value.open();
}

function closeDelete() {
  deletePopup.value.close();
}

async function confirmDelete() {
  if (!deleting.value || deletingBusy.value) return;
  deletingBusy.value = true;
  try {
    await deleteBill(deleting.value.id);
  } catch (error) {
    uni.showToast({ title: error.message || '删除失败', icon: 'none' });
    deletingBusy.value = false;
    return;
  }
  deletingBusy.value = false;
  deletePopup.value.close();
  deleting.value = null;
  uni.showToast({ title: '已删除', icon: 'none' });
  loadBills();
}

function openFilter() {
  draft.type = filterType.value;
  draft.category = filterCategory.value;
  if (draft.category && !filterOptions.value.includes(draft.category)) {
    draft.category = '';
  }
  filterPopup.value.open();
}

function closeFilter() {
  filterPopup.value.close();
}

function setDraftType(type) {
  draft.type = type;
  if (draft.category && !filterOptions.value.includes(draft.category)) {
    draft.category = '';
  }
}

function applyFilters() {
  filterType.value = draft.type;
  filterCategory.value = draft.category;
  closeFilter();
  loadBills();
}

function resetFilters() {
  draft.type = '';
  draft.category = '';
  filterType.value = '';
  filterCategory.value = '';
  closeFilter();
  loadBills();
}

function clearFilters() {
  filterType.value = '';
  filterCategory.value = '';
  loadBills();
}
</script>

<style scoped>
.page {
  min-height: 100vh;
  padding: 24rpx 28rpx 200rpx;
}

.toolbar {
  display: flex;
  align-items: center;
}

.search-box {
  flex: 1;
  display: flex;
  align-items: center;
  height: 84rpx;
  padding: 0 24rpx;
  background: var(--color-card);
  border-radius: 42rpx;
}

.search-icon {
  display: flex;
  align-items: center;
  padding: 10rpx 12rpx 10rpx 0;
}

.search-input {
  flex: 1;
  min-width: 0;
  height: 84rpx;
  padding: 0;
  font-size: 26rpx;
  color: var(--color-text);
}

.search-clear {
  display: flex;
  align-items: center;
  padding: 12rpx 0 12rpx 12rpx;
}

.filter-btn {
  display: flex;
  align-items: center;
  height: 84rpx;
  margin-left: 16rpx;
  padding: 0 24rpx;
  background: var(--color-card);
  border-radius: 42rpx;
}

.filter-text {
  margin-left: 8rpx;
  font-size: 26rpx;
  color: var(--color-text);
}

.filter-count {
  min-width: 32rpx;
  height: 32rpx;
  margin-left: 8rpx;
  padding: 0 8rpx;
  border-radius: 16rpx;
  background: var(--color-primary);
  color: #FFFFFF;
  font-size: 20rpx;
  line-height: 32rpx;
  text-align: center;
}

.filter-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 18rpx;
  padding: 0 8rpx;
}

.summary-text {
  font-size: 24rpx;
  color: var(--color-muted);
}

.summary-clear {
  display: flex;
  align-items: center;
  padding: 8rpx 0 8rpx 16rpx;
}

.summary-clear-text {
  margin-left: 4rpx;
  font-size: 24rpx;
  color: var(--color-muted);
}

.list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 24rpx 4rpx 16rpx;
}

.list-count {
  font-size: 26rpx;
  font-weight: 600;
  color: var(--color-text);
}

.list-hint {
  font-size: 22rpx;
  color: var(--color-muted);
}

.bill-card {
  display: flex;
  align-items: center;
  margin-bottom: 20rpx;
  padding: 24rpx;
  background: var(--color-card);
  border-radius: 28rpx;
}

.bill-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 76rpx;
  height: 76rpx;
  margin-right: 20rpx;
  border-radius: 24rpx;
}

.bill-icon.income {
  background: rgba(127, 174, 138, 0.18);
}

.bill-icon.expense {
  background: rgba(217, 133, 119, 0.16);
}

.bill-info {
  flex: 1;
  min-width: 0;
}

.bill-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.bill-category {
  flex: 1;
  min-width: 0;
  margin-right: 16rpx;
  overflow: hidden;
  font-size: 30rpx;
  font-weight: 600;
  color: var(--color-text);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bill-amount {
  flex-shrink: 0;
  font-size: 32rpx;
  font-weight: 700;
}

.bill-amount.income {
  color: var(--color-income);
}

.bill-amount.expense {
  color: var(--color-expense);
}

.bill-sub {
  margin-top: 8rpx;
}

.bill-remark {
  flex: 1;
  min-width: 0;
  margin-right: 12rpx;
  overflow: hidden;
  font-size: 24rpx;
  color: var(--color-muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bill-time {
  flex-shrink: 0;
  font-size: 22rpx;
  color: var(--color-muted);
}

.bill-delete {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-shrink: 0;
  width: 72rpx;
  height: 72rpx;
  margin-left: 8rpx;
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

.add-btn {
  position: fixed;
  right: 32rpx;
  bottom: 40rpx;
  z-index: 10;
  display: flex;
  align-items: center;
  height: 92rpx;
  padding: 0 34rpx;
  border-radius: 46rpx;
  background: var(--color-primary);
  color: #FFFFFF;
  box-shadow: 0 12rpx 30rpx rgba(245, 166, 91, 0.35);
}

.add-text {
  margin-left: 10rpx;
  font-size: 28rpx;
  font-weight: 600;
}

.sheet {
  display: flex;
  flex-direction: column;
  width: 750rpx;
  max-height: 90vh;
  overflow: hidden;
  border-radius: 32rpx 32rpx 0 0;
  background: var(--color-surface);
}

.sheet-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
  padding: 28rpx 36rpx 14rpx;
}

.sheet-title {
  font-size: 34rpx;
  font-weight: 600;
  color: var(--color-text);
}

.sheet-close {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64rpx;
  height: 64rpx;
  margin-right: -12rpx;
}

.sheet-body {
  max-height: 62vh;
  padding: 0 36rpx 24rpx;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

.sheet-foot {
  display: flex;
  flex-shrink: 0;
  padding: 20rpx 36rpx 28rpx;
  background: var(--color-surface);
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

.btn.danger {
  background: var(--color-expense);
  color: #FFFFFF;
}

.type-switch {
  display: flex;
  margin-top: 8rpx;
  padding: 8rpx;
  border-radius: 24rpx;
  background: var(--color-bg);
}

.type-item {
  flex: 1;
  height: 72rpx;
  border-radius: 18rpx;
  font-size: 28rpx;
  line-height: 72rpx;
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

.field-label {
  margin: 28rpx 0 16rpx;
  font-size: 26rpx;
  color: var(--color-muted);
}

.field-label.first {
  margin-top: 8rpx;
}

.amount-box {
  display: flex;
  align-items: center;
  height: 120rpx;
  padding: 0 28rpx;
  border-radius: 24rpx;
  background: var(--color-bg);
}

.currency {
  margin-right: 12rpx;
  font-size: 44rpx;
  font-weight: 600;
}

.amount-box.expense .currency {
  color: var(--color-expense);
}

.amount-box.income .currency {
  color: var(--color-income);
}

.amount-input {
  flex: 1;
  min-width: 0;
  height: 120rpx;
  padding: 0;
  font-size: 56rpx;
  font-weight: 700;
}

.amount-input.expense {
  color: var(--color-expense);
}

.amount-input.income {
  color: var(--color-income);
}

.chips {
  display: flex;
  flex-wrap: wrap;
  margin: 0 -8rpx;
}

.chip {
  height: 64rpx;
  margin: 0 8rpx 16rpx;
  padding: 0 24rpx;
  border: 2rpx solid transparent;
  border-radius: 32rpx;
  background: var(--color-bg);
  font-size: 26rpx;
  line-height: 60rpx;
  color: var(--color-text);
}

.chip.active {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: #FFFFFF;
  font-weight: 600;
}

.datetime-row {
  display: flex;
}

.date-picker {
  flex: 1.25;
}

.time-picker {
  flex: 1;
  margin-left: 16rpx;
}

.picker-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 84rpx;
  padding: 0 22rpx;
  border-radius: 20rpx;
  background: var(--color-bg);
}

.picker-label {
  margin-right: 12rpx;
  font-size: 24rpx;
  color: var(--color-muted);
}

.picker-value {
  font-size: 26rpx;
  color: var(--color-text);
}

.text-input {
  width: 100%;
  height: 88rpx;
  padding: 0 24rpx;
  border-radius: 20rpx;
  background: var(--color-bg);
  font-size: 28rpx;
  color: var(--color-text);
}

.dialog {
  width: 600rpx;
  padding: 40rpx 36rpx 32rpx;
  border-radius: 32rpx;
  background: var(--color-surface);
  text-align: center;
}

.dialog-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 96rpx;
  height: 96rpx;
  margin: 0 auto 24rpx;
  border-radius: 48rpx;
  background: rgba(217, 133, 119, 0.16);
}

.dialog-title {
  display: block;
  font-size: 32rpx;
  font-weight: 600;
  color: var(--color-text);
}

.dialog-desc {
  display: block;
  margin-top: 14rpx;
  font-size: 26rpx;
  line-height: 1.6;
  color: var(--color-muted);
}

.dialog-actions {
  display: flex;
  margin-top: 36rpx;
}
</style>
