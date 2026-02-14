# UnoCSS Inspector 使用说明

## 一、什么是 UnoCSS Inspector？

**UnoCSS Inspector** 是 UnoCSS 提供的**可视化开发调试工具**，可以在浏览器中：

- 🔍 **实时查看**页面中使用的原子类
- 📊 **统计信息**：查看生成的 CSS 规则数量、文件大小等
- 🎨 **样式调试**：检查元素使用的 UnoCSS 类名
- 🔧 **交互式探索**：点击元素查看对应的样式规则

## 二、如何启用 Inspector

### 方法一：通过环境变量（推荐）

在开发环境中，UnoCSS Inspector 默认会在开发模式下自动启用。

**检查当前配置：**

查看 `vite.config.ts` 第 71 行：
```typescript
UnoCSS(),
```

如果 Inspector 未自动启用，可以显式配置：

```typescript
UnoCSS({
  inspector: true, // 启用 Inspector
})
```

### 方法二：通过 URL 参数

在浏览器地址栏添加参数：
```
http://localhost:8081/?__unocss
```

## 三、如何使用

### 1. 启动开发服务器

```bash
pnpm run dev
```

### 2. 打开浏览器

访问开发地址（默认：`http://localhost:8081`）

### 3. 打开 Inspector

**方式一：快捷键**
- 按 `Ctrl + Shift + I`（Windows/Linux）
- 或 `Cmd + Option + I`（Mac）
- 在浏览器开发者工具中找到 **UnoCSS** 标签页

**方式二：URL 参数**
- 在地址栏添加 `?__unocss` 参数
- 例如：`http://localhost:8081/?__unocss`

**方式三：控制台命令**
- 打开浏览器控制台（F12）
- 输入：`__unocss_inspector__`

### 4. Inspector 界面功能

Inspector 界面通常包含以下部分：

1. **规则列表**
   - 显示所有生成的 CSS 规则
   - 可以搜索、过滤规则

2. **统计信息**
   - 总规则数
   - CSS 文件大小
   - 未使用的规则

3. **元素检查**
   - 点击页面元素，高亮显示使用的类名
   - 显示对应的 CSS 规则

4. **实时预览**
   - 修改类名，实时查看效果
   - 测试新的原子类

## 四、项目中的 UnoCSS 配置

**配置文件位置：** `uno.config.ts`

**当前配置：**

```32:92:uno.config.ts
export default defineConfig({
  // 自定义快捷类
  shortcuts: {
    "wh-full": "w-full h-full",
    "flex-center": "flex justify-center items-center",
    "flex-x-center": "flex justify-center",
    "flex-y-center": "flex items-center",
    "flex-x-start": "flex items-center justify-start",
    "flex-x-between": "flex items-center justify-between",
    "flex-x-end": "flex items-center justify-end",
  },
  theme: {
    colors: {
      primary: "var(--el-color-primary)",
      primary_dark: "var(--el-color-primary-light-5)",
    },
    breakpoints: Object.fromEntries(
      [640, 768, 1024, 1280, 1536, 1920, 2560].map((size, index) => [
        ["sm", "md", "lg", "xl", "2xl", "3xl", "4xl"][index],
        `${size}px`,
      ])
    ),
  },
  presets: [
    presetUno(),
    presetAttributify(),
    presetIcons({
      // 额外属性
      extraProperties: {
        display: "inline-block",
      },
      collections: {
        // svg 是图标集合名称，使用 `i-svg:图标名` 调用
        svg: FileSystemIconLoader(iconsDir, (svg) => {
          if (/data-keep-color/i.test(svg)) {
            return svg.replace(/\sdata-keep-color="[^"]*"/gi, "");
          }

          const normalized = svg.replace(
            /(fill|stroke)="(?!none)(?!currentColor)([^"]+)"/gi,
            '$1="currentColor"'
          );

          if (/fill="/.test(normalized) || /stroke="/.test(normalized)) {
            return normalized;
          }

          return normalized.replace(/^<svg /, '<svg fill="currentColor" ');
        }),
      },
    }),
    presetTypography(),
    presetWebFonts({
      fonts: {
        // ...
      },
    }),
  ],
  safelist: generateSafeList(),
  transformers: [transformerDirectives(), transformerVariantGroup()],
});
```

## 五、常用功能

### 1. 查看元素使用的类名

1. 打开 Inspector
2. 点击页面上的元素
3. 在 Inspector 中查看该元素使用的所有 UnoCSS 类名

### 2. 搜索样式规则

在 Inspector 的搜索框中输入类名，例如：
- `flex-center` - 查找自定义快捷类
- `i-svg:logo` - 查找图标类
- `text-primary` - 查找主题颜色

### 3. 查看生成的 CSS

Inspector 会显示：
- 原始类名（如：`flex-center`）
- 生成的 CSS 规则
- 对应的快捷类展开（如：`flex justify-center items-center`）

### 4. 调试样式问题

如果某个样式不生效：
1. 在 Inspector 中搜索该类名
2. 检查是否生成了对应的 CSS
3. 查看是否有冲突的样式规则

## 六、注意事项

1. **仅开发环境可用**
   - Inspector 只在开发模式下启用
   - 生产构建会自动禁用

2. **性能影响**
   - Inspector 会略微影响开发时的性能
   - 如果不需要，可以通过配置禁用

3. **浏览器兼容性**
   - 需要现代浏览器支持
   - 建议使用 Chrome、Edge 或 Firefox

## 七、禁用 Inspector

如果不需要 Inspector，可以在 `vite.config.ts` 中禁用：

```typescript
UnoCSS({
  inspector: false, // 禁用 Inspector
})
```

或者在 `uno.config.ts` 中配置：

```typescript
export default defineConfig({
  // ... 其他配置
  inspector: false, // 禁用 Inspector
})
```

## 八、相关资源

- [UnoCSS 官方文档](https://unocss.nodejs.cn/)
- [UnoCSS Inspector 文档](https://unocss.nodejs.cn/tools/inspector)
- [UnoCSS 交互式文档](https://unocss.nodejs.cn/interactive/)

## 九、项目中的 UnoCSS 使用示例

### 自定义快捷类

```vue
<!-- 使用自定义快捷类 -->
<div class="flex-center">居中内容</div>
<div class="flex-x-between">两端对齐</div>
```

### 图标使用

```vue
<!-- 使用本地 SVG 图标 -->
<div class="i-svg:logo"></div>
```

### 主题颜色

```vue
<!-- 使用主题颜色 -->
<div class="text-primary">主色文字</div>
<div class="bg-primary_dark">主色背景</div>
```

### 响应式断点

```vue
<!-- 使用自定义断点 -->
<div class="sm:text-sm md:text-base lg:text-lg">
  响应式文字大小
</div>
```
