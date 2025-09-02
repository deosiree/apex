<template>
  <div class="demo-container">
    <h2>树形选择组件示例</h2>

    <TreeSelect
      :data="mockData"
      :default-checked="['person1', 'person2']"
      @change="handleChange"
      @save-group="handleSaveGroup"
    />

    <div class="demo-info">
      <h3>选中的项目：</h3>
      <pre>{{ JSON.stringify(selectedItems, null, 2) }}</pre>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import TreeSelect from "./index.vue";

/**
 * 模拟数据
 */
const mockData = ref([
  {
    id: "dept1",
    label: "营销部",
    type: "department" as const,
    children: [
      {
        id: "person1",
        label: "张三",
        type: "person" as const,
        department: "营销部",
      },
      {
        id: "person2",
        label: "张三",
        type: "person" as const,
        department: "营销部",
      },
    ],
  },
  {
    id: "dept2",
    label: "业务部",
    type: "department" as const,
    children: [
      {
        id: "subdept1",
        label: "业务部子部1",
        type: "department" as const,
        children: [
          {
            id: "person3",
            label: "张四",
            type: "person" as const,
            department: "业务部子部1",
          },
          {
            id: "person4",
            label: "从五",
            type: "person" as const,
            department: "业务部子部1",
          },
        ],
      },
      {
        id: "subdept2",
        label: "业务部子部222",
        type: "department" as const,
        children: [
          {
            id: "person5",
            label: "业务四",
            type: "person" as const,
            department: "业务部子部222",
          },
          {
            id: "person6",
            label: "业务五",
            type: "person" as const,
            department: "业务部子部222",
          },
        ],
      },
    ],
  },
  {
    id: "dept3",
    label: "软件开发部",
    type: "department" as const,
    children: [
      {
        id: "person7",
        label: "李四",
        type: "person" as const,
        department: "软件开发部",
      },
      {
        id: "person8",
        label: "王五",
        type: "person" as const,
        department: "软件开发部",
      },
    ],
  },
]);

const selectedItems = ref<any[]>([]);

/**
 * 处理选择变化
 * @param items 选中的项目
 */
function handleChange(items: any[]) {
  selectedItems.value = items;
  console.log("选中的项目:", items);
}

/**
 * 处理保存分组
 * @param items 要保存的项目
 */
function handleSaveGroup(items: any[]) {
  console.log("保存分组:", items);
  // 这里可以调用API保存分组
}
</script>

<style scoped lang="scss">
.demo-container {
  max-width: 1200px;
  padding: 20px;
  margin: 0 auto;
}

.demo-info {
  padding: 16px;
  margin-top: 20px;
  background: #f5f7fa;
  border-radius: 4px;

  h3 {
    margin: 0 0 12px 0;
    color: #303133;
  }

  pre {
    padding: 12px;
    overflow-x: auto;
    font-size: 12px;
    background: #fff;
    border: 1px solid #e4e7ed;
    border-radius: 4px;
  }
}
</style>
