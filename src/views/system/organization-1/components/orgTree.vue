<template>
  <div class="org-tree-container h-full">
    <div class="tree-header">
      <h3>组织架构树</h3>
      <el-button type="default" @click="addNode()">
        <el-icon><Plus /></el-icon>
        新建组织
      </el-button>
    </div>

    <div class="tree-content h-full">
      <el-tree :data="treeData" node-key="id" :expand-on-click-node="false" class="org-tree">
        <template #default="{ data }">
          <div class="custom-tree-node group">
            <span class="node-label">
              <div :class="`i-svg:${data.icon} node-icon`" style="font-size: 16px"></div>
              {{ data.label }}
            </span>
            <span class="node-actions">
              <el-button link @click.stop="addNode(data)">
                <el-icon><Plus /></el-icon>
              </el-button>
              <el-button link @click.stop="editNode(data)">
                <el-icon><Edit /></el-icon>
              </el-button>
              <el-button link @click.stop="deleteNode(data)">
                <el-icon><Delete /></el-icon>
              </el-button>
            </span>
          </div>
        </template>
      </el-tree>
    </div>

    <!-- 添加/编辑对话框 -->
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="500px" @close="cancelEdit">
      <el-form :model="formData" label-width="80px">
        <el-form-item label="名称">
          <el-input v-model="formData.label" placeholder="请输入名称" @keyup.enter="saveNode" />
        </el-form-item>
        <!--        <el-form-item label="类型">-->
        <!--          <el-select v-model="formData.type" disabled>-->
        <!--            <el-option label="公司" value="company" />-->
        <!--            <el-option label="部门" value="department" />-->
        <!--            <el-option label="团队" value="team" />-->
        <!--          </el-select>-->
        <!--        </el-form-item>-->
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="cancelEdit">取消</el-button>
          <el-button type="primary" @click="saveNode">确定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";

// 定义组织节点类型
interface OrgNode {
  id: string;
  label: string;
  type: "company" | "department" | "team";
  parentId?: string;
  children?: OrgNode[];
  icon?: string;
}

// 响应式数据
const treeData = ref<OrgNode[]>([
  {
    id: "1",
    label: "公司1",
    type: "company",
    icon: "org_top",
    children: [
      {
        id: "1-1",
        label: "部门1-1",
        type: "department",
        parentId: "1",
        icon: "org_group",
        children: [
          { id: "1-1-1", label: "组1-1", type: "team", parentId: "1-1", icon: "org_group_member" },
          { id: "1-1-2", label: "组1-2", type: "team", parentId: "1-1", icon: "org_group_member" },
          { id: "1-1-3", label: "组1-3", type: "team", parentId: "1-1", icon: "org_group_member" },
        ],
      },
      {
        id: "1-2",
        label: "部门1-2",
        type: "department",
        parentId: "1",
        icon: "org_group",
        children: [
          {
            id: "1-2-1",
            label: "组1-2-1",
            type: "team",
            parentId: "1-2",
            icon: "org_group_member",
          },
          {
            id: "1-2-2",
            label: "组1-2-2",
            type: "team",
            parentId: "1-2",
            icon: "org_group_member",
          },
          {
            id: "1-2-3",
            label: "组1-2-3",
            type: "team",
            parentId: "1-2",
            icon: "org_group_member",
          },
        ],
      },
    ],
  },
  {
    id: "2",
    label: "公司2",
    type: "company",
    icon: "org_top",
    children: [
      {
        id: "2-1",
        label: "部门2-1",
        type: "department",
        parentId: "2",
        icon: "org_group",
        children: [
          { id: "2-1-1", label: "组2-1", type: "team", parentId: "2-1", icon: "org_group_member" },
          { id: "2-1-2", label: "组2-2", type: "team", parentId: "2-1", icon: "org_group_member" },
          { id: "2-1-3", label: "组2-3", type: "team", parentId: "2-1", icon: "org_group_member" },
        ],
      },
      {
        id: "2-2",
        label: "部门2-2",
        type: "department",
        parentId: "2",
        icon: "org_group",
        children: [
          {
            id: "2-2-1",
            label: "组2-2-1",
            type: "team",
            parentId: "2-2",
            icon: "org_group_member",
          },
          {
            id: "2-2-2",
            label: "组2-2-2",
            type: "team",
            parentId: "2-2",
            icon: "org_group_member",
          },
          {
            id: "2-2-3",
            label: "组2-2-3",
            type: "team",
            parentId: "2-2",
            icon: "org_group_member",
          },
        ],
      },
    ],
  },
]);

const currentNode = ref<OrgNode | null>(null);
const selectedParentNode = ref<OrgNode | null>(null);
const dialogVisible = ref(false);
const dialogTitle = ref("");
const formData = reactive({
  label: "",
  type: "company" as "company" | "department" | "team",
});

// 生成唯一ID
const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

// 查找父节点
const findParentNode = (nodes: OrgNode[], childId: string): OrgNode | null => {
  for (const node of nodes) {
    if (node.children) {
      for (const child of node.children) {
        if (child.id === childId) return node;
      }
      const found = findParentNode(node.children, childId);
      if (found) return found;
    }
  }
  return null;
};

// 添加节点
const addNode = (parentNode?: OrgNode) => {
  currentNode.value = null;
  selectedParentNode.value = parentNode || null;
  if (parentNode) {
    const nextType = getNextType(parentNode.type);
    dialogTitle.value = `添加`;
    formData.type = nextType;
  } else {
    dialogTitle.value = "新建公司";
    formData.type = "company";
  }
  formData.label = "";
  dialogVisible.value = true;
};

// 编辑节点
const editNode = (node: OrgNode) => {
  currentNode.value = node;
  dialogTitle.value = `编辑${getTypeName(node.type)}`;
  formData.label = node.label;
  formData.type = node.type;
  dialogVisible.value = true;
};

// 删除节点
const deleteNode = async (node: OrgNode) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除${getTypeName(node.type)}"${node.label}"吗？`,
      "确认删除",
      {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning",
        buttonSize: "small",
      }
    );

    const parentNode = findParentNode(treeData.value, node.id);
    if (parentNode && parentNode.children) {
      const index = parentNode.children.findIndex((child) => child.id === node.id);
      if (index > -1) {
        parentNode.children.splice(index, 1);
        ElMessage.success("删除成功");
      }
    } else {
      // 删除顶级公司
      const index = treeData.value.findIndex((item) => item.id === node.id);
      if (index > -1) {
        treeData.value.splice(index, 1);
        ElMessage.success("删除成功");
      }
    }
  } catch {
    // 用户取消删除
  }
};

// 获取类型名称
const getTypeName = (type: string) => {
  const typeMap = {
    company: "公司",
    department: "部门",
    team: "团队",
  };
  return typeMap[type as keyof typeof typeMap] || "";
};

// 获取下一级类型
const getNextType = (currentType: string): "company" | "department" | "team" => {
  const typeMap: Record<string, "company" | "department" | "team"> = {
    company: "department",
    department: "team",
    team: "team",
  };
  return typeMap[currentType] || "company";
};

// 保存节点
const saveNode = () => {
  if (!formData.label.trim()) {
    ElMessage.warning("请输入名称");
    return;
  }

  if (currentNode.value) {
    // 编辑现有节点
    currentNode.value.label = formData.label;
    ElMessage.success("编辑成功");
  } else {
    // 添加新节点
    const newNode: OrgNode = {
      id: generateId(),
      label: formData.label,
      type: formData.type,
      icon:
        formData.type === "company"
          ? "org_top"
          : formData.type === "department"
            ? "org_group"
            : "org_group_member",
    };

    if (formData.type === "company") {
      // 添加顶级公司
      newNode.children = [];
      treeData.value.push(newNode);
    } else if (selectedParentNode.value) {
      // 添加子节点到选中的父节点
      if (!selectedParentNode.value.children) {
        selectedParentNode.value.children = [];
      }
      newNode.parentId = selectedParentNode.value.id;
      selectedParentNode.value.children.push(newNode);
    } else {
      ElMessage.warning("请先选择父节点");
      return;
    }
    ElMessage.success("添加成功");
  }

  dialogVisible.value = false;
};

// 取消操作
const cancelEdit = () => {
  dialogVisible.value = false;
  currentNode.value = null;
  selectedParentNode.value = null;
};
</script>

<style scoped lang="scss">
.org-tree-container {
  width: 320px;
  padding-top: 16px;
  padding-right: 10px;
  padding-left: 14px;
  background: var(--menu-background);
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  .tree-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 15px;
    margin-bottom: 20px;
    border-bottom: 1px solid #ebeef5;

    h3 {
      margin: 0;
      font-size: 18px;
      font-weight: 600;
    }
  }

  .tree-content {
    .org-tree {
      .custom-tree-node {
        display: flex;
        align-items: center;
        justify-content: space-between;
        width: 100%;
        height: 28px;

        .node-label {
          display: flex;
          flex: 1;
          align-items: center;

          .node-icon {
            display: inline-block;
            width: 1em;
            height: 1em;
            margin-right: 8px;
            font-size: 16px;
            vertical-align: middle;
          }
        }

        .node-actions {
          display: none;
          margin-left: 10px;

          .el-button {
            padding: 2px 4px;
            margin-left: 4px;
          }
        }

        &:hover {
          background-color: #f0f2f5;
          border-radius: 4px;

          .node-label {
            color: var(--el-color-primary);

            .node-icon {
              color: inherit;

              svg {
                fill: currentColor !important;
              }

              svg path {
                fill: currentColor !important;
              }
            }
          }
          .node-actions {
            display: flex;
          }
        }
      }
    }
  }
}

.dialog-footer {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}
</style>
