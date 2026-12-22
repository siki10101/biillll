<script setup>
import { onLaunch } from '@dcloudio/uni-app';

onLaunch(() => {});
</script>

<style>
page {
  --color-primary: #F5A65B;
  --color-bg: #FFF6EC;
  --color-card: #FBE9D7;
  --color-surface: #FFF9F2;
  --color-text: #4A382B;
  --color-muted: #A38F7C;
  --color-income: #7FAE8A;
  --color-expense: #D98577;
  --color-line: #F0DFCD;
  background-color: var(--color-bg);
  color: var(--color-text);
  font-family: -apple-system, BlinkMacSystemFont, 'Helvetica Neue', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  font-size: 28rpx;
  line-height: 1.5;
}

view,
input,
textarea,
button,
picker,
scroll-view {
  box-sizing: border-box;
}

button::after {
  border: none;
}
</style>
