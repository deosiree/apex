<template>
  <div class="database-manager app-container">
    <!-- 主内容区域 -->
    <div class="main-content">
      <!-- 左侧连接树 -->
      <div class="sidebar">
        <div class="connection-tree">
          <el-tree
            :data="connectionData"
            :props="treeProps"
            node-key="id"
            :expand-on-click-node="false"
            default-expand-all
            @node-click="handleNodeClick"
          >
            <template #default="{ node, data }">
              <div
                class="tree-node"
                :class="{ active: selectedNode?.id === data.id }"
                @contextmenu="handleNodeContextMenu($event, data)"
              >
                <div
                  :class="`i-svg:${getNodeIcon(data.type)} mr-5px`"
                  style="width: 18px; height: 18px"
                />
                <span class="node-label">{{ node.label }}</span>
                <span v-if="data.count" class="node-count">({{ data.count }})</span>
              </div>
            </template>
          </el-tree>
        </div>

        <!-- 右键菜单 -->
        <div
          v-show="contextMenuVisible"
          class="context-menu"
          :style="{ left: contextMenuPosition.x + 'px', top: contextMenuPosition.y + 'px' }"
          @click.stop
        >
          <!-- 表格节点菜单 -->
          <div v-if="contextMenuNode?.type === 'table'">
            <div class="context-menu-item" @click="handleDesignTable">
              <el-icon><Grid /></el-icon>
              设计表
            </div>
            <div class="context-menu-item" @click="handleDeleteTable">
              <el-icon><Delete /></el-icon>
              删除表
            </div>
          </div>
          <!-- 表文件夹节点菜单 -->
          <div v-if="contextMenuNode?.type === 'folder' && contextMenuNode?.label === '表'">
            <div class="context-menu-item" @click="handleNewTable">
              <el-icon><Plus /></el-icon>
              新建表
            </div>
            <div class="context-menu-item" @click="handleDeleteTableFolder">
              <el-icon><Delete /></el-icon>
              删除表文件夹
            </div>
          </div>
          <!-- 连接节点菜单 -->
          <div v-if="contextMenuNode?.type === 'connection'">
            <div class="context-menu-item" @click="handleAddDatabase">
              <el-icon><Plus /></el-icon>
              新建数据库
            </div>
            <div class="context-menu-item" @click="handleDeleteConnection">
              <el-icon><Delete /></el-icon>
              删除连接
            </div>
          </div>
          <!-- 数据库节点菜单 -->
          <div v-if="contextMenuNode?.type === 'database'">
            <div class="context-menu-item" @click="handleAddTableToDatabase">
              <el-icon><Plus /></el-icon>
              新建表
            </div>

            <div class="context-menu-item" @click="handleDeleteDatabase">
              <el-icon><Delete /></el-icon>
              删除数据库
            </div>
          </div>
          <div
            v-if="contextMenuNode?.type === 'schema'"
            class="context-menu-item"
            @click="handleAddTableFolderToDatabase"
          >
            <el-icon><Plus /></el-icon>
            新建表文件夹
          </div>

          <!-- 连接文件夹菜单 -->
          <div
            v-if="contextMenuNode?.label === '连接'"
            class="context-menu-item"
            @click="handleNewConnection"
          >
            <el-icon><Plus /></el-icon>
            新建连接
          </div>
        </div>
      </div>

      <!-- 右侧内容区域 -->
      <div class="content-area">
        <!-- 表格编辑区域 -->
        <div v-if="currentTable" class="table-editor">
          <!-- 视图切换按钮 -->
          <div class="view-switch">
            <div class="view-switch-right">
              <el-button-group>
                <el-button
                  :type="!isDataView ? 'primary' : 'default'"
                  size="small"
                  @click="switchToFieldDesign"
                >
                  设计表
                </el-button>
                <el-button
                  :type="isDataView ? 'primary' : 'default'"
                  size="small"
                  @click="switchToDataView"
                >
                  查看数据
                </el-button>
              </el-button-group>
            </div>
          </div>
          <!-- 有数据或字段设计模式时显示表格 -->
          <div class="table-container">
            <div class="button-wrapper">
              <template v-if="!isDataView">
                <el-button type="default" size="small" @click="handleSave">
                  <el-icon class="mr-5px"><Check /></el-icon>
                  保存
                </el-button>
                <el-button type="default" size="small" @click="handleAddField">
                  <el-icon class="mr-5px"><Plus /></el-icon>
                  添加字段
                </el-button>
                <el-button type="default" size="small" @click="handleInsertField">
                  <el-icon class="mr-5px"><Plus /></el-icon>
                  插入字段
                </el-button>
                <el-button type="default" size="small" @click="handleDeleteField">
                  <el-icon class="mr-5px"><Delete /></el-icon>
                  删除字段
                </el-button>
                <el-button type="default" size="small" @click="handlePrimaryKey">
                  <el-icon class="mr-5px"><Key /></el-icon>
                  主键
                </el-button>
                <el-button type="default" size="small" @click="handleMoveUp">
                  <el-icon class="mr-5px"><ArrowUp /></el-icon>
                  上移
                </el-button>
                <el-button type="default" size="small" @click="handleMoveDown">
                  <el-icon class="mr-5px"><ArrowDown /></el-icon>
                  下移
                </el-button>
              </template>
              <template v-if="isDataView">
                <el-button type="default" size="small" @click="handleAddRow">
                  <el-icon class="mr-5px"><Plus /></el-icon>
                  添加行
                </el-button>
                <el-button type="default" size="small" @click="handleDeleteRow">
                  <el-icon class="mr-5px"><Delete /></el-icon>
                  删除行
                </el-button>
                <el-button type="default" size="small" @click="handleSaveData">
                  <el-icon class="mr-5px"><Check /></el-icon>
                  保存
                </el-button>
              </template>
            </div>
            <el-table
              ref="xGrid"
              :data="gridOptions.data"
              :height="400"
              style="flex: 1"
              border
              stripe
              @selection-change="handleTableEvents.selectionChange"
              @cell-contextmenu="handleCellContextMenu"
            >
              <!-- 选择列 -->
              <el-table-column type="selection" width="55" />

              <!-- 动态生成列 -->
              <el-table-column
                v-for="column in gridOptions.columns"
                :key="column.field || column.type"
                :prop="column.field"
                :label="column.title || column.label"
                :width="column.width"
              >
                <template #default="scope">
                  <!-- 字段设计模式 - 可编辑 -->
                  <template v-if="!isDataView && column.editRender">
                    <el-input
                      v-if="column.editRender.name === 'input'"
                      v-model="scope.row[column.field]"
                      size="small"
                      @blur="handleFieldEdit(scope.row, column.field, scope.row[column.field])"
                    />
                    <el-select
                      v-else-if="column.editRender.name === 'select'"
                      v-model="scope.row[column.field]"
                      size="small"
                      @change="handleFieldEdit(scope.row, column.field, scope.row[column.field])"
                    >
                      <el-option
                        v-for="option in column.editRender.options"
                        :key="option.value"
                        :label="option.label"
                        :value="option.value"
                      />
                    </el-select>
                    <span v-else>{{ formatCellValue(scope.row[column.field], column) }}</span>
                  </template>

                  <!-- 数据查看模式 - 可编辑 -->
                  <template v-else-if="isDataView && column.editRender">
                    <el-input
                      v-if="column.editRender.name === 'input'"
                      v-model="scope.row[column.field]"
                      size="small"
                      @blur="handleDataEdit(scope.row, column.field, scope.row[column.field])"
                    />
                    <el-select
                      v-else-if="column.editRender.name === 'select'"
                      v-model="scope.row[column.field]"
                      size="small"
                      @change="handleDataEdit(scope.row, column.field, scope.row[column.field])"
                    >
                      <el-option
                        v-for="option in column.editRender.options"
                        :key="option.value"
                        :label="option.label"
                        :value="option.value"
                      />
                    </el-select>
                    <span v-else>{{ formatCellValue(scope.row[column.field], column) }}</span>
                  </template>

                  <!-- 默认显示 -->
                  <template v-else>
                    {{ formatCellValue(scope.row[column.field], column) }}
                  </template>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </div>

        <!-- 空状态 -->
        <div v-if="!currentTable" class="empty-state">
          <el-empty description="请选择左侧的树节点进行编辑" />
        </div>
      </div>
    </div>
    <div v-if="currentTable && isDataView" class="status-bar">
      <div class="status-right">
        <span>共 {{ currentTableData.length }} 行数据</span>
      </div>
    </div>
  </div>

  <!-- 表格右键菜单 -->
  <div
    v-show="tableContextMenuVisible"
    class="table-context-menu"
    :style="{ left: tableContextMenuPosition.x + 'px', top: tableContextMenuPosition.y + 'px' }"
    @click.stop
  >
    <div class="context-menu-item" @click="handleCopyCell">
      <el-icon><DocumentCopy /></el-icon>
      复制
    </div>
    <div class="context-menu-item" @click="handlePasteCell">
      <el-icon><DocumentAdd /></el-icon>
      粘贴
    </div>
    <div class="context-menu-item" @click="handleCopyRow">
      <el-icon><DocumentCopy /></el-icon>
      复制行
    </div>
    <div class="context-menu-item" @click="handlePasteRow">
      <el-icon><DocumentAdd /></el-icon>
      粘贴行
    </div>
  </div>

  <!-- 保存对话框 -->
  <el-dialog
    v-model="saveDialogVisible"
    title="另存为"
    width="400px"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
  >
    <div class="save-dialog-content">
      <div class="form-item">
        <label>表名称:</label>
        <el-input
          ref="tableNameInput"
          v-model="tableName"
          placeholder="请输入表名称"
          @keyup.enter="handleSaveConfirm"
        />
      </div>
    </div>
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleSaveCancel">取消</el-button>
        <el-button type="primary" @click="handleSaveConfirm">保存</el-button>
      </div>
    </template>
  </el-dialog>

  <!-- 新建连接对话框 -->
  <el-dialog
    v-model="newConnectionDialogVisible"
    title="新建连接"
    width="500px"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
  >
    <el-form
      ref="newConnectionFormRef"
      :model="newConnectionForm"
      :rules="newConnectionRules"
      label-width="100px"
      class="new-connection-form"
    >
      <el-form-item label="连接名称:" prop="name">
        <el-input
          v-model="newConnectionForm.name"
          placeholder="请输入连接名称"
          @keyup.enter="handleNewConnectionConfirm"
        />
      </el-form-item>
      <el-form-item label="主机:" prop="host">
        <el-input
          v-model="newConnectionForm.host"
          placeholder="localhost"
          @keyup.enter="handleNewConnectionConfirm"
        />
      </el-form-item>
      <el-form-item label="端口:" prop="port">
        <el-input
          v-model="newConnectionForm.port"
          placeholder="5432"
          @keyup.enter="handleNewConnectionConfirm"
        />
      </el-form-item>
      <el-form-item label="初始数据库:" prop="database">
        <el-select
          v-model="newConnectionForm.database"
          placeholder="请选择初始数据库"
          style="width: 100%"
          @keyup.enter="handleNewConnectionConfirm"
        >
          <el-option
            v-for="db in initialDatabaseOptions"
            :key="db.value"
            :label="db.label"
            :value="db.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="用户名:" prop="username">
        <el-input
          v-model="newConnectionForm.username"
          placeholder="postgres"
          @keyup.enter="handleNewConnectionConfirm"
        />
      </el-form-item>
      <el-form-item label="密码:" prop="password">
        <el-input
          v-model="newConnectionForm.password"
          type="password"
          placeholder="请输入密码"
          show-password
          @keyup.enter="handleNewConnectionConfirm"
        />
      </el-form-item>
      <el-form-item>
        <el-checkbox v-model="newConnectionForm.savePassword">保存密码</el-checkbox>
      </el-form-item>
    </el-form>
    <template #footer>
      <div class="dialog-footer">
        <el-button size="small" @click="handleTestConnection">测试连接</el-button>
        <div class="dialog-footer-right">
          <el-button size="small" @click="handleNewConnectionCancel">取消</el-button>
          <el-button type="primary" size="small" @click="handleNewConnectionConfirm">
            确定
          </el-button>
        </div>
      </div>
    </template>
  </el-dialog>

  <!-- 新建数据库对话框 -->
  <el-dialog
    v-model="newDatabaseDialogVisible"
    title="新建数据库"
    width="400px"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
  >
    <div class="new-database-dialog-content">
      <div class="form-item">
        <label>数据库名称:</label>
        <el-input
          v-model="newDatabaseName"
          placeholder="请输入数据库名称"
          @keyup.enter="handleNewDatabaseConfirm"
        />
      </div>
      <div class="form-item">
        <label>连接信息:</label>
        <div class="connection-info">
          <span class="connection-name">{{ currentConnectionForDatabase?.label }}</span>
        </div>
      </div>
    </div>
    <template #footer>
      <div class="dialog-footer">
        <el-button size="small" @click="handleNewDatabaseCancel">取消</el-button>
        <el-button type="primary" size="small" @click="handleNewDatabaseConfirm">确定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, onMounted, watch, nextTick } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import {
  Grid,
  Check,
  Plus,
  Delete,
  Key,
  ArrowUp,
  ArrowDown,
  DocumentCopy,
  DocumentAdd,
} from "@element-plus/icons-vue";

// 类型定义
interface TableField {
  id: number;
  name: string;
  type: string;
  length: string;
  decimal: string;
  notNull: boolean;
  key: string;
  comment: string;
}

interface TreeNode {
  id: string;
  label: string;
  type: string;
  count?: number;
  children?: TreeNode[];
  connectionInfo?: {
    host: string;
    port: string;
    database: string;
    username: string;
    password: string;
  };
}

// 响应式数据
const selectedNode = ref<TreeNode | null>(null);
const currentTable = ref<TreeNode | null>(null);
const contextMenuVisible = ref(false);
const contextMenuPosition = ref({ x: 0, y: 0 });
const contextMenuNode = ref<TreeNode | null>(null);
const isDataView = ref(false); // 控制显示模式：true为数据查看，false为字段设计

// 表格右键菜单相关
const tableContextMenuVisible = ref(false);
const tableContextMenuPosition = ref({ x: 0, y: 0 });
const currentContextCell = ref<{ row: any; column: any; cell: any } | null>(null);

// 剪贴板数据
const clipboardData = ref<{
  type: "cell" | "row";
  data: any;
  field?: string;
} | null>(null);

const saveDialogVisible = ref(false);
const tableName = ref("");
const currentSavingTable = ref<TreeNode | null>(null);
const newConnectionDialogVisible = ref(false);
const newConnectionFormRef = ref();
const newConnectionForm = ref({
  name: "",
  host: "localhost",
  port: "5432",
  database: "postgres",
  username: "postgres",
  password: "",
  savePassword: true,
});

// 新建连接表单验证规则
const newConnectionRules = {
  name: [
    { required: true, message: "请输入连接名称", trigger: "blur" },
    { min: 1, max: 50, message: "连接名称长度在 1 到 50 个字符", trigger: "blur" },
  ],
  host: [{ required: true, message: "请输入主机地址", trigger: "blur" }],
  port: [
    { required: true, message: "请输入端口号", trigger: "blur" },
    { pattern: /^\d+$/, message: "端口号必须是数字", trigger: "blur" },
  ],
  database: [{ required: true, message: "请选择初始数据库", trigger: "change" }],
  username: [{ required: true, message: "请输入用户名", trigger: "blur" }],
  password: [{ required: true, message: "请输入密码", trigger: "blur" }],
};
const newDatabaseDialogVisible = ref(false);
const newDatabaseName = ref("");
const currentConnectionForDatabase = ref<TreeNode | null>(null);

// 为每个表格维护独立的字段数据
const tableFieldsMap = ref<Record<string, TableField[]>>({});
const tableDataMap = ref<Record<string, any[]>>({});

// 初始数据库选项
const initialDatabaseOptions = [
  { label: "Postgres", value: "postgres" },
  { label: "Mysql", value: "mysql" },
  { label: "Influx", value: "influx" },
  { label: "SQLite", value: "sqlite" },
  { label: "MongoDB", value: "mongodb" },
];

// 表格字段数据
const tableFields = ref<TableField[]>([
  {
    id: 1,
    name: "id",
    type: "INTEGER",
    length: "",
    decimal: "",
    notNull: true,
    key: "PRIMARY",
    comment: "主键ID",
  },
  {
    id: 2,
    name: "ptype",
    type: "VARCHAR",
    length: "10",
    decimal: "",
    notNull: true,
    key: "",
    comment: "策略类型",
  },
  {
    id: 3,
    name: "v0",
    type: "VARCHAR",
    length: "256",
    decimal: "",
    notNull: false,
    key: "",
    comment: "角色",
  },
  {
    id: 4,
    name: "v1",
    type: "VARCHAR",
    length: "256",
    decimal: "",
    notNull: false,
    key: "",
    comment: "资源",
  },
  {
    id: 5,
    name: "v2",
    type: "VARCHAR",
    length: "256",
    decimal: "",
    notNull: false,
    key: "",
    comment: "操作",
  },
  {
    id: 6,
    name: "v3",
    type: "VARCHAR",
    length: "256",
    decimal: "",
    notNull: false,
    key: "",
    comment: "扩展字段1",
  },
  {
    id: 7,
    name: "v4",
    type: "VARCHAR",
    length: "256",
    decimal: "",
    notNull: false,
    key: "",
    comment: "扩展字段2",
  },
  {
    id: 8,
    name: "v5",
    type: "VARCHAR",
    length: "256",
    decimal: "",
    notNull: false,
    key: "",
    comment: "扩展字段3",
  },
]);

// 表格数据
const tableData = ref([
  {
    id: 1,
    ptype: "p",
    v0: "1",
    v1: "/v1/sys/login",
    v2: "POST",
    v3: "",
    v4: "",
    v5: "",
  },
  {
    id: 2,
    ptype: "p",
    v0: "1",
    v1: "/v1/sys/randomImage",
    v2: "GET",
    v3: "",
    v4: "",
    v5: "",
  },
  {
    id: 3,
    ptype: "p",
    v0: "1",
    v1: "/v1/sys/getUserList",
    v2: "GET",
    v3: "",
    v4: "",
    v5: "",
  },
  {
    id: 4,
    ptype: "p",
    v0: "1",
    v1: "/v1/sys/register",
    v2: "POST",
    v3: "",
    v4: "",
    v5: "",
  },
  {
    id: 5,
    ptype: "p",
    v0: "1",
    v1: "/v1/sys/updateUserInfo",
    v2: "PUT",
    v3: "",
    v4: "",
    v5: "",
  },
  {
    id: 6,
    ptype: "p",
    v0: "1",
    v1: "/v1/sys/resetUserPassword",
    v2: "POST",
    v3: "",
    v4: "",
    v5: "",
  },
  {
    id: 7,
    ptype: "p",
    v0: "1",
    v1: "/v1/sys/deleteUser",
    v2: "DELETE",
    v3: "",
    v4: "",
    v5: "",
  },
  {
    id: 8,
    ptype: "p",
    v0: "1",
    v1: "/v1/sys/menu/getMenu",
    v2: "GET",
    v3: "",
    v4: "",
    v5: "",
  },
  {
    id: 9,
    ptype: "p",
    v0: "1",
    v1: "/v1/sys/menu/getMenuList",
    v2: "GET",
    v3: "",
    v4: "",
    v5: "",
  },
  {
    id: 10,
    ptype: "p",
    v0: "1",
    v1: "/v1/sys/menu/addBaseMenu",
    v2: "POST",
    v3: "",
    v4: "",
    v5: "",
  },
  {
    id: 11,
    ptype: "p",
    v0: "1",
    v1: "/v1/sys/menu/getBaseMenuTree",
    v2: "GET",
    v3: "",
    v4: "",
    v5: "",
  },
  {
    id: 12,
    ptype: "p",
    v0: "1",
    v1: "/v1/sys/menu/getMenuAuthority",
    v2: "GET",
    v3: "",
    v4: "",
    v5: "",
  },
  {
    id: 13,
    ptype: "p",
    v0: "1",
    v1: "/v1/sys/menu/getBaseMenuById",
    v2: "GET",
    v3: "",
    v4: "",
    v5: "",
  },
  {
    id: 14,
    ptype: "p",
    v0: "1",
    v1: "/v1/sys/menu/updateBaseMenu",
    v2: "PUT",
    v3: "",
    v4: "",
    v5: "",
  },
  {
    id: 15,
    ptype: "p",
    v0: "1",
    v1: "/v1/sys/menu/deleteBaseMenu",
    v2: "DELETE",
    v3: "",
    v4: "",
    v5: "",
  },
  {
    id: 16,
    ptype: "p",
    v0: "1",
    v1: "/v1/sys/authority/getAuthorityList",
    v2: "GET",
    v3: "",
    v4: "",
    v5: "",
  },
  {
    id: 17,
    ptype: "p",
    v0: "1",
    v1: "/v1/sys/authority/addAuthorityMenu",
    v2: "POST",
    v3: "",
    v4: "",
    v5: "",
  },
  {
    id: 18,
    ptype: "p",
    v0: "1",
    v1: "/v1/sys/authority/updateAuthority",
    v2: "PUT",
    v3: "",
    v4: "",
    v5: "",
  },
  {
    id: 19,
    ptype: "p",
    v0: "1",
    v1: "/v1/sys/authority/createAuthority",
    v2: "POST",
    v3: "",
    v4: "",
    v5: "",
  },
  {
    id: 20,
    ptype: "p",
    v0: "1",
    v1: "/v1/sys/authority/deleteAuthority",
    v2: "DELETE",
    v3: "",
    v4: "",
    v5: "",
  },
  {
    id: 21,
    ptype: "p",
    v0: "1",
    v1: "/v1/sys/api/getApiList",
    v2: "GET",
    v3: "",
    v4: "",
    v5: "",
  },
  {
    id: 22,
    ptype: "p",
    v0: "1",
    v1: "/v1/sys/api/createApi",
    v2: "POST",
    v3: "",
    v4: "",
    v5: "",
  },
  {
    id: 23,
    ptype: "p",
    v0: "1",
    v1: "/v1/sys/api/deleteApi",
    v2: "DELETE",
    v3: "",
    v4: "",
    v5: "",
  },
  {
    id: 24,
    ptype: "p",
    v0: "1",
    v1: "/v1/sys/api/getAllApiList",
    v2: "GET",
    v3: "",
    v4: "",
    v5: "",
  },
  {
    id: 25,
    ptype: "p",
    v0: "1",
    v1: "/v1/sys/api/deleteApisByIds",
    v2: "DELETE",
    v3: "",
    v4: "",
    v5: "",
  },
  {
    id: 26,
    ptype: "p",
    v0: "1",
    v1: "/v1/sys/api/updateApi",
    v2: "PUT",
    v3: "",
    v4: "",
    v5: "",
  },
]);

// 连接树数据
const connectionData = ref<TreeNode[]>([
  {
    id: "connections",
    label: "连接",
    type: "connections",
    children: [
      {
        id: "postgres",
        label: "postgres",
        type: "connection",
        children: [
          {
            id: "public",
            label: "public",
            type: "schema",
            children: [
              {
                id: "tables",
                label: "表",
                type: "folder",
                count: 3,
                children: [
                  {
                    id: "casbin_rule",
                    label: "casbin_rule",
                    type: "table",
                  },
                  {
                    id: "sys_apis",
                    label: "sys_apis",
                    type: "table",
                  },
                  {
                    id: "sys_base_menus",
                    label: "sys_base_menus",
                    type: "table",
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
]);

// 树配置
const treeProps = {
  children: "children",
  label: "label",
};

// 获取当前表格的字段数据
const currentTableFields = computed(() => {
  if (!currentTable.value) return [];
  return tableFieldsMap.value[currentTable.value.id] || [];
});

// 获取当前表格的数据
const currentTableData = computed(() => {
  if (!currentTable.value) return [];
  return tableDataMap.value[currentTable.value.id] || [];
});

// Element Plus 表格配置
const xGrid = ref<any>();

// 根据字段定义生成数据表格列
const generateDataColumns = (fields: TableField[]) => {
  const columns: any[] = [];

  fields.forEach((field) => {
    const column: any = {
      field: field.name,
      title: field.name,
      width: getColumnWidth(field.type),
    };

    // 根据字段类型设置不同的编辑渲染器
    if (field.type.toUpperCase() === "BOOLEAN") {
      column.formatter = ({ cellValue }: any) => {
        return cellValue ? "✓" : "✗";
      };
      column.editRender = {
        name: "select",
        options: [
          { label: "false", value: false },
          { label: "true", value: true },
        ],
      };
    } else {
      column.editRender = { name: "input" };
    }

    columns.push(column);
  });

  return columns;
};

// 生成字段设计模式的列配置
const generateFieldColumns = () => {
  return [
    {
      field: "name",
      title: "名称",
      width: 200,
      editRender: { name: "input" },
    },
    {
      field: "type",
      title: "类型",
      width: 150,
      editRender: {
        name: "select",
        options: [
          { label: "INTEGER", value: "INTEGER" },
          { label: "VARCHAR", value: "VARCHAR" },
          { label: "TEXT", value: "TEXT" },
          { label: "BOOLEAN", value: "BOOLEAN" },
          { label: "TIMESTAMP", value: "TIMESTAMP" },
          { label: "DECIMAL", value: "DECIMAL" },
          { label: "DATE", value: "DATE" },
          { label: "JSON", value: "JSON" },
        ],
        immediate: true, // 立即更新
        autofocus: true, // 自动聚焦
      },
    },
    {
      field: "length",
      title: "长度",
      width: 100,
      editRender: { name: "input" },
    },
    {
      field: "decimal",
      title: "小数点",
      width: 100,
      editRender: { name: "input" },
    },
    {
      field: "notNull",
      title: "不是 null",
      width: 100,
      formatter: ({ cellValue }: any) => {
        return cellValue ? "✓" : "✗";
      },
      editRender: {
        name: "select",
        options: [
          { label: "false", value: false },
          { label: "true", value: true },
        ],
      },
    },
    {
      field: "key",
      title: "键",
      width: 100,
      formatter: ({ cellValue }: any) => {
        if (cellValue === "PRIMARY") {
          return "🔑"; // 使用 emoji 作为钥匙图标
        }
        return cellValue || "";
      },
      editRender: {
        name: "select",
        options: [
          { label: "PRIMARY", value: "PRIMARY" },
          { label: "UNIQUE", value: "UNIQUE" },
          { label: "INDEX", value: "INDEX" },
        ],
      },
    },
    {
      field: "comment",
      title: "注释",
      editRender: { name: "input" },
    },
  ];
};

// 根据字段类型获取列宽度
const getColumnWidth = (type: string) => {
  switch (type.toUpperCase()) {
    case "INTEGER":
    case "INT":
    case "BIGINT":
      return 100;
    case "VARCHAR":
    case "CHAR":
      return 200;
    case "TEXT":
      return 200;
    case "BOOLEAN":
      return 80;
    case "TIMESTAMP":
    case "DATETIME":
      return 150;
    case "DECIMAL":
    case "NUMERIC":
      return 120;
    case "DATE":
      return 120;
    case "JSON":
      return 200;
    default:
      return 120;
  }
};

// 计算当前应该使用的表格配置
const gridOptions = computed(() => {
  if (isDataView.value) {
    // 数据查看模式
    return {
      data: currentTableData.value,
      columns: generateDataColumns(currentTableFields.value),
    };
  } else {
    // 字段设计模式
    return {
      data: currentTableFields.value,
      columns: generateFieldColumns(),
    };
  }
});

// Element Plus 表格事件处理
const handleTableEvents = {
  selectionChange: (selection: any[]) => {
    selectedRows.value = selection;
  },
};

// 视图切换函数
const switchToFieldDesign = () => {
  isDataView.value = false;
};

const switchToDataView = () => {
  isDataView.value = true;
};

const handleNodeClick = (data: TreeNode) => {
  selectedNode.value = data;
  if (data.type === "table") {
    // 左键点击表格节点查看数据
    currentTable.value = data;
    isDataView.value = true; // 默认切换到数据查看模式

    // 初始化数据
    if (!tableDataMap.value[data.id]) {
      if (data.id === "casbin_rule") {
        tableDataMap.value[data.id] = [...tableData.value];
      } else {
        const fields = tableFieldsMap.value[data.id] || [];
        if (fields.length > 0) {
          const sampleData = [];
          for (let i = 1; i <= 5; i++) {
            const row: any = { id: i };
            fields.forEach((field) => {
              if (field.name !== "id") {
                row[field.name] = "";
              }
            });
            sampleData.push(row);
          }
          tableDataMap.value[data.id] = sampleData;
        } else {
          tableDataMap.value[data.id] = [];
        }
      }
    }

    // 初始化字段
    if (!tableFieldsMap.value[data.id]) {
      if (data.id === "casbin_rule") {
        tableFieldsMap.value[data.id] = [...tableFields.value];
      } else {
        tableFieldsMap.value[data.id] = [];
      }
    }
  }
};

const handleNodeContextMenu = (event: MouseEvent, data: TreeNode) => {
  event.preventDefault();
  event.stopPropagation();

  contextMenuNode.value = data;
  contextMenuPosition.value = { x: event.clientX, y: event.clientY };
  contextMenuVisible.value = true;
};

const handleDesignTable = () => {
  if (contextMenuNode.value && contextMenuNode.value.type === "table") {
    currentTable.value = contextMenuNode.value;
    isDataView.value = false; // 切换到字段设计模式

    // 初始化字段数据
    if (!tableFieldsMap.value[contextMenuNode.value.id]) {
      if (contextMenuNode.value.id === "casbin_rule") {
        tableFieldsMap.value[contextMenuNode.value.id] = [...tableFields.value];
      } else {
        tableFieldsMap.value[contextMenuNode.value.id] = [];
      }
    }
  }
  contextMenuVisible.value = false;
};

const handleNewTable = () => {
  if (contextMenuNode.value && contextMenuNode.value.type === "folder") {
    // 创建新的表格节点
    const newTableId = `new_table_${Date.now()}`;
    const newTable: TreeNode = {
      id: newTableId,
      label: "无标题",
      type: "table",
    };

    // 将新表添加到右键点击的文件夹下面
    if (!contextMenuNode.value.children) {
      contextMenuNode.value.children = [];
    }
    contextMenuNode.value.children.push(newTable);

    // 设置当前表格
    currentTable.value = newTable;
    isDataView.value = false; // 新建表默认为字段设计模式

    // 初始化新表的字段数据
    tableFieldsMap.value[newTableId] = [];
    tableDataMap.value[newTableId] = [];

    ElMessage.success("新建表成功，请设计表结构");
  }
  contextMenuVisible.value = false;
};

// 保存对话框相关函数
const handleSaveConfirm = () => {
  if (!tableName.value.trim()) {
    ElMessage.warning("请输入表名称");
    return;
  }

  if (currentSavingTable.value) {
    // 更新表格名称
    currentSavingTable.value.label = tableName.value.trim();

    // 注意：表已经在 handleNewTable 中添加到了正确的文件夹中
    // 这里只需要更新名称即可，不需要重新添加到树中

    ElMessage.success("表格保存成功");
  }

  // 关闭对话框
  saveDialogVisible.value = false;
  tableName.value = "";
  currentSavingTable.value = null;
};

const handleSaveCancel = () => {
  saveDialogVisible.value = false;
  tableName.value = "";
  currentSavingTable.value = null;
};

// 表格操作函数
const handleDeleteTable = () => {
  if (contextMenuNode.value && contextMenuNode.value.type === "table") {
    ElMessageBox.confirm(`确定要删除表 "${contextMenuNode.value.label}" 吗？`, "确认删除", {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning",
    })
      .then(() => {
        // 从左侧树中删除表
        removeTableFromTree(contextMenuNode.value!);
        // 清空相关数据
        delete tableFieldsMap.value[contextMenuNode.value!.id];
        delete tableDataMap.value[contextMenuNode.value!.id];

        ElMessage.success("表删除成功");
      })
      .catch(() => {
        // 用户取消删除
      });
  }
  contextMenuVisible.value = false;
};

const handleAddTableFolderToDatabase = () => {
  if (contextMenuNode.value && contextMenuNode.value.type === "database") {
    const newTableFolder: TreeNode = {
      id: `tables_${Date.now()}`,
      label: "表",
      type: "folder",
      children: [],
    };

    if (!contextMenuNode.value.children) {
      contextMenuNode.value.children = [];
    }
    contextMenuNode.value.children.push(newTableFolder);

    ElMessage.success("表文件夹添加成功");
  }
  contextMenuVisible.value = false;
};

const handleDeleteTableFolder = () => {
  if (
    contextMenuNode.value &&
    contextMenuNode.value.type === "folder" &&
    contextMenuNode.value.label === "表"
  ) {
    ElMessageBox.confirm(`确定要删除表文件夹 "${contextMenuNode.value.label}" 吗？`, "确认删除", {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning",
    })
      .then(() => {
        removeNodeFromTree(contextMenuNode.value!);
        ElMessage.success("表文件夹删除成功");
      })
      .catch(() => {
        // 用户取消删除
      });
  }
  contextMenuVisible.value = false;
};

const handleNewDatabaseConfirm = () => {
  if (!newDatabaseName.value.trim()) {
    ElMessage.warning("请输入数据库名称");
    return;
  }

  if (!currentConnectionForDatabase.value) {
    ElMessage.error("连接信息丢失，请重新操作");
    return;
  }

  // 创建新的数据库节点
  const newDatabase: TreeNode = {
    id: `db_${Date.now()}`,
    label: newDatabaseName.value.trim(),
    type: "database",
    children: [],
  };

  // 添加到当前连接下
  if (!currentConnectionForDatabase.value.children) {
    currentConnectionForDatabase.value.children = [];
  }
  currentConnectionForDatabase.value.children.push(newDatabase);

  ElMessage.success("新建数据库成功");
  newDatabaseDialogVisible.value = false;
  newDatabaseName.value = "";
  currentConnectionForDatabase.value = null;
};

const handleNewDatabaseCancel = () => {
  newDatabaseDialogVisible.value = false;
  newDatabaseName.value = "";
  currentConnectionForDatabase.value = null;
};

// 数据库操作函数
const handleAddDatabase = () => {
  if (contextMenuNode.value && contextMenuNode.value.type === "connection") {
    // 保存当前连接引用，用于后续创建数据库
    currentConnectionForDatabase.value = contextMenuNode.value;
    // 打开新建数据库对话框
    newDatabaseDialogVisible.value = true;
    newDatabaseName.value = "";
  }
  contextMenuVisible.value = false;
};

const handleDeleteDatabase = () => {
  if (contextMenuNode.value && contextMenuNode.value.type === "database") {
    ElMessageBox.confirm(`确定要删除数据库 "${contextMenuNode.value.label}" 吗？`, "确认删除", {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning",
    })
      .then(() => {
        removeNodeFromTree(contextMenuNode.value!);
        ElMessage.success("数据库删除成功");
      })
      .catch(() => {
        // 用户取消删除
      });
  }
  contextMenuVisible.value = false;
};

// 连接操作函数
const handleDeleteConnection = () => {
  if (contextMenuNode.value && contextMenuNode.value.type === "connection") {
    ElMessageBox.confirm(`确定要删除连接 "${contextMenuNode.value.label}" 吗？`, "确认删除", {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning",
    })
      .then(() => {
        removeNodeFromTree(contextMenuNode.value!);
        ElMessage.success("连接删除成功");
      })
      .catch(() => {
        // 用户取消删除
      });
  }
  contextMenuVisible.value = false;
};

// 辅助函数
const removeTableFromTree = (tableNode: TreeNode) => {
  // 递归查找并删除表节点
  const removeFromChildren = (nodes: TreeNode[]): boolean => {
    for (let i = 0; i < nodes.length; i++) {
      if (nodes[i].id === tableNode.id) {
        nodes.splice(i, 1);
        return true;
      }
      if (nodes[i].children && removeFromChildren(nodes[i].children!)) {
        return true;
      }
    }
    return false;
  };

  removeFromChildren(connectionData.value);
};

const removeNodeFromTree = (node: TreeNode) => {
  // 递归查找并删除节点
  const removeFromChildren = (nodes: TreeNode[]): boolean => {
    for (let i = 0; i < nodes.length; i++) {
      if (nodes[i].id === node.id) {
        nodes.splice(i, 1);
        return true;
      }
      if (nodes[i].children && removeFromChildren(nodes[i].children!)) {
        return true;
      }
    }
    return false;
  };

  removeFromChildren(connectionData.value);
};

// 直接操作图标的处理函数
const handleNewConnection = () => {
  newConnectionDialogVisible.value = true;
  resetNewConnectionForm();
  contextMenuVisible.value = false;
};

const handleNewConnectionConfirm = async () => {
  // 表单验证
  await newConnectionFormRef.value.validate();

  // 创建新的连接节点
  const newConnection: TreeNode = {
    id: `connection_${Date.now()}`,
    label: newConnectionForm.value.name.trim(),
    type: "connection",
    children: [],
    // 保存连接信息
    connectionInfo: {
      host: newConnectionForm.value.host,
      port: newConnectionForm.value.port,
      database: newConnectionForm.value.database,
      username: newConnectionForm.value.username,
      password: newConnectionForm.value.savePassword ? newConnectionForm.value.password : "",
    },
  };

  // 添加到连接文件夹下
  const connectionsFolder = connectionData.value.find((node) => node.label === "连接");
  if (connectionsFolder && connectionsFolder.children) {
    connectionsFolder.children.push(newConnection);
  }

  ElMessage.success("新建连接成功");
  newConnectionDialogVisible.value = false;
  resetNewConnectionForm();
};

// 重置新建连接表单
const resetNewConnectionForm = () => {
  newConnectionForm.value = {
    name: "",
    host: "localhost",
    port: "5432",
    database: "postgres",
    username: "postgres",
    password: "",
    savePassword: true,
  };
  newConnectionFormRef.value?.clearValidate();
};

// 测试连接
const handleTestConnection = async () => {
  try {
    await newConnectionFormRef.value.validate();
    // 这里可以添加实际的连接测试逻辑
    ElMessage.success("连接测试成功");
  } catch {
    ElMessage.error("请检查连接参数");
  }
};

const handleNewConnectionCancel = () => {
  newConnectionDialogVisible.value = false;
  resetNewConnectionForm();
};

const handleAddTableToDatabase = () => {
  if (contextMenuNode.value && contextMenuNode.value.type === "database") {
    // 创建新的表格节点
    const newTableId = `new_table_${Date.now()}`;
    const newTable: TreeNode = {
      id: newTableId,
      label: "无标题",
      type: "table",
    };

    // 将新表添加到数据库节点下面
    if (!contextMenuNode.value.children) {
      contextMenuNode.value.children = [];
    }
    contextMenuNode.value.children.push(newTable);

    // 设置当前表格
    currentTable.value = newTable;
    isDataView.value = false; // 新建表默认为字段设计模式

    // 初始化新表的字段数据
    tableFieldsMap.value[newTableId] = [];
    tableDataMap.value[newTableId] = [];

    ElMessage.success("新建表成功，请设计表结构");
  }
  contextMenuVisible.value = false;
};

// 监听对话框显示状态，自动聚焦输入框
const tableNameInput = ref<HTMLElement>();
watch(saveDialogVisible, (visible) => {
  if (visible) {
    nextTick(() => {
      tableNameInput.value?.focus();
    });
  }
});

// 数据操作相关函数
const handleAddRow = () => {
  if (!currentTable.value) return;

  const fields = currentTableFields.value;
  if (fields.length === 0) {
    ElMessage.warning("请先设计表字段");
    return;
  }

  const newRow: any = {
    id: currentTableData.value.length + 1,
  };

  // 根据字段定义生成新行数据
  fields.forEach((field) => {
    if (field.name !== "id") {
      newRow[field.name] = "";
    }
  });

  if (!tableDataMap.value[currentTable.value.id]) {
    tableDataMap.value[currentTable.value.id] = [];
  }
  tableDataMap.value[currentTable.value.id].push(newRow);

  ElMessage.success("添加新行成功");
};

const handleDeleteRow = () => {
  if (!currentTable.value) return;

  const selectRecords = selectedRows.value;
  if (selectRecords && selectRecords.length > 0) {
    const ids = selectRecords.map((record: any) => record.id);
    tableDataMap.value[currentTable.value.id] = tableDataMap.value[currentTable.value.id].filter(
      (row) => !ids.includes(row.id)
    );
    ElMessage.success(`删除 ${selectRecords.length} 行数据成功`);
  } else {
    ElMessage.warning("请先选择要删除的行");
  }
};

const handleSaveData = () => {
  // 这里可以添加保存到数据库的逻辑
  ElMessage.success("数据保存成功");
};

const handleSave = () => {
  console.log("保存表格结构");

  // 如果是新建的表，弹出保存对话框
  if (currentTable.value && currentTable.value.id.startsWith("new_table_")) {
    currentSavingTable.value = currentTable.value;
    tableName.value = currentTable.value.label;
    saveDialogVisible.value = true;
  } else {
    ElMessage.success("表格结构保存成功");
  }
};

const handleAddField = () => {
  if (!currentTable.value) return;

  const newField: TableField = {
    id: Date.now(),
    name: "",
    type: "VARCHAR",
    length: "",
    decimal: "",
    notNull: false,
    key: "",
    comment: "",
  };

  if (!tableFieldsMap.value[currentTable.value.id]) {
    tableFieldsMap.value[currentTable.value.id] = [];
  }
  tableFieldsMap.value[currentTable.value.id].push(newField);
};

const handleDeleteField = () => {
  if (!currentTable.value) return;

  const selectRecords = selectedRows.value;
  if (selectRecords && selectRecords.length > 0) {
    const ids = selectRecords.map((record: any) => record.id);
    tableFieldsMap.value[currentTable.value.id] = tableFieldsMap.value[
      currentTable.value.id
    ].filter((field) => !ids.includes(field.id));
  } else {
    ElMessage.warning("请先选择要删除的字段");
  }
};

const handleInsertField = () => {
  if (!currentTable.value) return;

  const selectRecords = selectedRows.value;
  if (selectRecords && selectRecords.length === 1) {
    const currentFields = tableFieldsMap.value[currentTable.value.id] || [];
    const selectedIndex = currentFields.findIndex((field) => field.id === selectRecords[0].id);
    if (selectedIndex !== -1) {
      const newField: TableField = {
        id: Date.now(),
        name: "",
        type: "VARCHAR",
        length: "",
        decimal: "",
        notNull: false,
        key: "",
        comment: "",
      };
      currentFields.splice(selectedIndex, 0, newField);
      tableFieldsMap.value[currentTable.value.id] = [...currentFields];
      ElMessage.success("字段插入成功");
    }
  } else {
    ElMessage.warning("请先选择一个字段进行插入");
  }
};

const handlePrimaryKey = () => {
  if (!currentTable.value) return;

  const selectRecords = selectedRows.value;
  if (selectRecords && selectRecords.length === 1) {
    const currentFields = tableFieldsMap.value[currentTable.value.id] || [];
    // 清除其他字段的主键设置
    currentFields.forEach((field) => {
      if (field.key === "PRIMARY") {
        field.key = "";
      }
    });
    // 设置选中字段为主键
    const selectedField = currentFields.find((field) => field.id === selectRecords[0].id);
    if (selectedField) {
      selectedField.key = "PRIMARY";
      tableFieldsMap.value[currentTable.value.id] = [...currentFields];
      ElMessage.success("主键设置成功");
    }
  } else {
    ElMessage.warning("请先选择一个字段设置为主键");
  }
};

const handleMoveUp = () => {
  if (!currentTable.value) return;

  const selectRecords = selectedRows.value;
  if (selectRecords && selectRecords.length === 1) {
    const currentFields = tableFieldsMap.value[currentTable.value.id] || [];
    const selectedIndex = currentFields.findIndex((field) => field.id === selectRecords[0].id);
    if (selectedIndex > 0) {
      const temp = currentFields[selectedIndex];
      currentFields[selectedIndex] = currentFields[selectedIndex - 1];
      currentFields[selectedIndex - 1] = temp;
      tableFieldsMap.value[currentTable.value.id] = [...currentFields];
      ElMessage.success("字段上移成功");
    } else {
      ElMessage.warning("已经是第一个字段，无法上移");
    }
  } else {
    ElMessage.warning("请先选择一个字段进行移动");
  }
};

const handleMoveDown = () => {
  if (!currentTable.value) return;

  const selectRecords = selectedRows.value;
  if (selectRecords && selectRecords.length === 1) {
    const currentFields = tableFieldsMap.value[currentTable.value.id] || [];
    const selectedIndex = currentFields.findIndex((field) => field.id === selectRecords[0].id);
    if (selectedIndex < currentFields.length - 1) {
      const temp = currentFields[selectedIndex];
      currentFields[selectedIndex] = currentFields[selectedIndex + 1];
      currentFields[selectedIndex + 1] = temp;
      tableFieldsMap.value[currentTable.value.id] = [...currentFields];
      ElMessage.success("字段下移成功");
    } else {
      ElMessage.warning("已经是最后一个字段，无法下移");
    }
  } else {
    ElMessage.warning("请先选择一个字段进行移动");
  }
};

// 选择变化处理
const selectedRows = ref<any[]>([]);

// 字段编辑处理
const handleFieldEdit = (row: any, field: string, value: any) => {
  if (!currentTable.value) return;

  // 更新字段数据
  const currentFields = tableFieldsMap.value[currentTable.value.id] || [];
  const fieldIndex = currentFields.findIndex((f: any) => f.id === row.id);
  if (fieldIndex !== -1) {
    (currentFields[fieldIndex] as any)[field] = value;
    tableFieldsMap.value[currentTable.value.id] = [...currentFields];
  }
};

// 数据编辑处理
const handleDataEdit = (row: any, field: string, value: any) => {
  if (!currentTable.value) return;

  // 更新数据
  const currentData = tableDataMap.value[currentTable.value.id] || [];
  const dataIndex = currentData.findIndex((d: any) => d.id === row.id);
  if (dataIndex !== -1) {
    currentData[dataIndex][field] = value;
    tableDataMap.value[currentTable.value.id] = [...currentData];
  }
};

// 格式化单元格值
const formatCellValue = (value: any, column: any) => {
  if (column.formatter) {
    return column.formatter({ cellValue: value });
  }
  return value;
};

const getNodeIcon = (type: string) => {
  const iconMap: Record<string, string> = {
    folder: "table",
    database: "database",
    schema: "datatable",
    table: "table",
    view: "datatable",
    function: "datatype",
    connections: "connect",
  };
  return iconMap[type] || "datatype";
};

// 表格右键菜单处理
const handleCellContextMenu = (row: any, column: any, cell: any, event: MouseEvent) => {
  event.preventDefault();
  currentContextCell.value = { row, column, cell };
  tableContextMenuPosition.value = { x: event.clientX, y: event.clientY };
  tableContextMenuVisible.value = true;
};

// 复制单元格
const handleCopyCell = () => {
  if (!currentContextCell.value) return;

  const { row, column } = currentContextCell.value;
  const value = row[column.property];

  clipboardData.value = {
    type: "cell",
    data: value,
    field: column.property,
  };

  // 复制到系统剪贴板
  navigator.clipboard
    .writeText(String(value))
    .then(() => {
      ElMessage.success("已复制到剪贴板");
    })
    .catch(() => {
      ElMessage.warning("复制失败，但已保存到内部剪贴板");
    });

  tableContextMenuVisible.value = false;
};

// 粘贴单元格
const handlePasteCell = () => {
  if (!currentContextCell.value || !clipboardData.value) return;

  const { row, column } = currentContextCell.value;

  if (clipboardData.value.type === "cell") {
    row[column.property] = clipboardData.value.data;

    // 更新数据
    if (isDataView.value) {
      handleDataEdit(row, column.property, clipboardData.value.data);
    } else {
      handleFieldEdit(row, column.property, clipboardData.value.data);
    }

    ElMessage.success("粘贴成功");
  }

  tableContextMenuVisible.value = false;
};

// 复制行
const handleCopyRow = () => {
  if (!currentContextCell.value) return;

  const { row } = currentContextCell.value;

  clipboardData.value = {
    type: "row",
    data: { ...row },
  };

  // 复制到系统剪贴板
  const rowData = JSON.stringify(row);
  navigator.clipboard
    .writeText(rowData)
    .then(() => {
      ElMessage.success("已复制行到剪贴板");
    })
    .catch(() => {
      ElMessage.warning("复制失败，但已保存到内部剪贴板");
    });

  tableContextMenuVisible.value = false;
};

// 粘贴行
const handlePasteRow = () => {
  if (!clipboardData.value || clipboardData.value.type !== "row") return;

  if (isDataView.value) {
    // 数据查看模式 - 添加新行
    if (!currentTable.value) return;

    const newRow = { ...clipboardData.value.data };
    newRow.id = Date.now(); // 生成新的ID

    if (!tableDataMap.value[currentTable.value.id]) {
      tableDataMap.value[currentTable.value.id] = [];
    }
    tableDataMap.value[currentTable.value.id].push(newRow);

    ElMessage.success("已粘贴新行");
  } else {
    // 字段设计模式 - 添加新字段
    if (!currentTable.value) return;

    const newField = { ...clipboardData.value.data };
    newField.id = Date.now(); // 生成新的ID

    if (!tableFieldsMap.value[currentTable.value.id]) {
      tableFieldsMap.value[currentTable.value.id] = [];
    }
    tableFieldsMap.value[currentTable.value.id].push(newField);

    ElMessage.success("已粘贴新字段");
  }

  tableContextMenuVisible.value = false;
};

// 监听数据变化，同步到表格
onMounted(() => {
  // 初始化默认表格数据
  tableFieldsMap.value["casbin_rule"] = [...tableFields.value];
  tableDataMap.value["casbin_rule"] = [...tableData.value];

  console.log("表格初始化完成");
  console.log("表格配置:", gridOptions);
  console.log("表格数据:", tableFields.value);

  // 添加全局点击事件监听，关闭右键菜单
  document.addEventListener("click", () => {
    contextMenuVisible.value = false;
    tableContextMenuVisible.value = false;
  });
});
</script>

<style lang="scss">
// 全局样式，确保没有页面级滚动条
html,
body {
  height: 100%;
  padding: 0;
  margin: 0;
  overflow: hidden;
}

.database-manager {
  display: flex;
  flex-direction: column;
  height: calc(100% - 16px);
  padding: 16px; // 覆盖全局的 padding
  overflow: hidden;
  background-color: var(--el-bg-color-page);
  .el-input__wrapper {
    box-shadow: none !important;
  }
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 50px;
  padding: 0 16px;
  background-color: #fff;
  border-bottom: 1px solid #e4e7ed;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);

  .toolbar-left,
  .toolbar-right {
    display: flex;
    gap: 8px;
  }
}

.main-content {
  display: flex;
  flex: 1;
  min-height: 0; // 确保flex子元素可以收缩
  overflow: hidden;
}

.sidebar {
  display: flex;
  flex-direction: column;
  width: 280px;
  background-color: var(--menu-background);

  .sidebar-header {
    padding: 16px;
    border-bottom: 1px solid #e4e7ed;

    h3 {
      margin: 0;
      font-size: 16px;
      font-weight: 600;
      color: #303133;
    }
  }

  .connection-tree {
    flex: 1;
    padding: 8px 0;
    overflow-x: hidden;
    overflow-y: auto;

    .tree-node {
      position: relative;
      display: flex;
      align-items: center;
      cursor: pointer;
      border-radius: 4px;

      // &:hover {
      //   background-color: #f5f7fa;
      // }

      // &.active {
      //   background-color: #ecf5ff;
      //   color: #409eff;
      // }

      .node-icon {
        margin-right: 8px;
        font-size: 16px;
        color: #909399;
      }

      .node-label {
        flex: 1;
        font-size: 14px;
      }

      .node-count {
        font-size: 12px;
        color: #909399;
      }
    }
  }
}

.content-area {
  display: flex;
  flex: 1;
  flex-direction: column;
  overflow: hidden;
  background-color: var(--el-bg-color);
}

.content-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  background-color: #fafafa;
  border-bottom: 1px solid #e4e7ed;

  .header-left {
    h3 {
      margin: 0;
      font-size: 16px;
      font-weight: 600;
      color: #303133;
    }
  }

  .header-right {
    .el-button-group {
      .el-button {
        font-size: 12px;
      }
    }
  }
}

.empty-state {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  background-color: var(--menu-background);
}

.context-menu {
  position: fixed;
  z-index: 9999;
  min-width: 120px;
  padding: 4px 0;
  background-color: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);

  .context-menu-item {
    display: flex;
    gap: 8px;
    align-items: center;
    padding: 8px 16px;
    font-size: 14px;
    color: #606266;
    cursor: pointer;

    &:hover {
      background-color: #f5f7fa;
    }
  }
}

.status-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 32px;
  padding: 0 16px;
  font-size: 12px;
  color: #606266;
  background-color: #f5f5f5;
  border-top: 1px solid #e4e7ed;

  .status-left {
    .sql-query {
      font-family: "Courier New", monospace;
      color: #409eff;
    }
  }

  .status-right {
    font-weight: 500;
  }
}

.save-dialog-content,
.new-connection-dialog-content,
.new-database-dialog-content {
  .form-item {
    display: flex;
    align-items: center;
    margin-bottom: 16px;

    label {
      width: 80px;
      margin-right: 12px;
      font-size: 14px;
      color: #606266;
    }

    .el-input,
    .el-select {
      flex: 1;
    }

    .connection-info {
      display: flex;
      flex: 1;
      gap: 8px;
      align-items: center;

      .connection-name {
        font-weight: 500;
        color: #303133;
      }
    }
  }
}

.dialog-footer {
  display: flex;
  align-items: center;

  .dialog-footer-right {
    display: flex;
    gap: 8px;
  }
}

.table-editor {
  display: flex;
  flex: 1;
  flex-direction: column;
  height: 100%;
  padding: 16px;
  overflow: hidden;
  background-color: var(--el-bg-color);

  .view-switch {
    display: flex;
    justify-content: flex-end;
    margin-bottom: 16px;
    border-bottom: 1px solid var(--sidebar-background-2);

    .view-switch-right {
      .el-button-group {
        .el-button {
          font-weight: 500;

          &.el-button--primary {
            background-color: #409eff;
            border-color: #409eff;
          }

          &.el-button--default {
            color: #606266;
            background-color: #fff;
            border-color: #dcdfe6;

            &:hover {
              background-color: #f5f7fa;
              border-color: #c0c4cc;
            }
          }
        }
      }
    }
  }

  // 表格容器
  .table-container {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0; // 重要：允许flex子元素收缩
    padding-bottom: 10px; // 减少底部间距
    overflow: hidden;
    background-color: var(--el-bg-color);
  }

  // 表格和按钮之间的间距

  :deep(.el-table) {
    background-color: var(--el-bg-color);

    .el-table__cell {
      padding: 8px;
      color: var(--el-text-color-primary);
      background-color: var(--el-bg-color);
    }

    .el-table__header {
      background-color: var(--el-fill-color-light);
    }

    .el-table__header th {
      color: var(--el-text-color-primary);
      background-color: var(--el-fill-color-light);
    }

    .el-input,
    .el-select {
      width: 100%;
    }
  }
}

.button-wrapper {
  margin-bottom: 16px;
  background-color: var(--el-bg-color);
}

// 自定义滚动条样式
:deep(.el-table__body-wrapper) {
  &::-webkit-scrollbar {
    width: 8px;
    height: 8px;
  }

  &::-webkit-scrollbar-track {
    background: transparent;
  }

  &::-webkit-scrollbar-thumb {
    background: #f8f8f9;
    border-radius: 4px;
  }

  &::-webkit-scrollbar-thumb:hover {
    background: #e4e7ed;
  }
}
</style>
