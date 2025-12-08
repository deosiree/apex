<template>
  <div class="data-search">
    <el-card shadow="hover" style="width: 100%; height: 100%">
      <div class="table-manage-container app-container">
        <!-- 搜索条件区域 -->
        <div class="search-wrapper">
          <div class="filter-item">
            <span class="filter-label">租户：</span>
            <el-select
              v-model="selectedTenant"
              placeholder="请选择租户"
              class="filter-select"
              clearable
              filterable
              @change="handleTenantChange"
            >
              <el-option
                v-for="item in tenantOptions"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
          </div>
          <div class="filter-item">
            <span class="filter-label">边端设备：</span>
            <el-select
              v-model="selectedDevice"
              placeholder="请选择边端设备"
              class="filter-select"
              clearable
              filterable
              :disabled="!selectedTenant"
              @change="handleDeviceChange"
            >
              <el-option
                v-for="item in deviceOptions"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
          </div>
          <div class="filter-item">
            <span class="filter-label">数据库：</span>
            <el-select
              v-model="selectedTemplate"
              placeholder="请选择数据库"
              class="filter-select"
              clearable
              filterable
              :disabled="!selectedDevice"
              @change="handleTemplateChange"
            >
              <el-option
                v-for="item in templateOptions"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
          </div>

          <el-button type="primary" plain @click="handleSearch">确定</el-button>
          <el-button type="primary" plain style="display: none" @click="handleNewQuery">
            新建查询
          </el-button>
        </div>
        <!-- 主内容区域 -->

        <div class="main-content">
          <Split style="width: 100%" class="flex" :gutter-size="2">
            <SplitArea :size="20" :min-size="280" min-w="280px">
              <!-- 左侧树形结构 -->
              <div class="sidebar h-full">
                <!-- 搜索框 - 固定在顶部 -->
                <div class="tree-search-wrapper">
                  <el-input
                    v-model="treeSearchKeyword"
                    placeholder="请输入关键字搜索"
                    clearable
                    class="tree-search-input"
                  >
                    <template #prefix>
                      <el-icon><Search /></el-icon>
                    </template>
                  </el-input>
                </div>
                <!-- 树容器 - 可滚动 -->
                <div class="tree-container">
                  <el-tree
                    ref="treeRef"
                    :data="treeData"
                    :props="treeProps"
                    node-key="id"
                    :expand-on-click-node="false"
                    :default-expand-all="true"
                    :filter-node-method="filterNode"
                    @node-click="handleNodeClick"
                  >
                    <template #default="{ data }">
                      <div
                        class="tree-node"
                        :class="{ active: selectedNode?.id === data.id }"
                        @contextmenu.prevent="handleTreeNodeContextMenu($event, data)"
                      >
                        <div class="node-content">
                          <div
                            :class="`i-svg:${getNodeIcon(data)} mr-5px`"
                            style="width: 16px; height: 16px"
                          />
                          <span class="node-label">{{ getDisplayName(data) }}</span>
                        </div>
                        <div
                          v-if="data.type === 'table'"
                          class="node-actions"
                          style="display: none"
                        >
                          <el-button
                            link
                            size="small"
                            title="删除"
                            @click.stop="handleDeleteTableNode(data)"
                          >
                            <el-icon><Delete /></el-icon>
                          </el-button>
                          <el-button
                            link
                            size="small"
                            title="重命名"
                            @click.stop="handleRenameTableNode(data)"
                          >
                            <el-icon><Edit /></el-icon>
                          </el-button>
                        </div>
                        <!-- 模式节点下面可以新增模型库 -->
                        <div
                          v-else-if="data.type === 'schema'"
                          class="node-actions"
                          style="display: none"
                        >
                          <el-button
                            link
                            size="small"
                            title="新增"
                            @click.stop="handleAddDirNode(data)"
                          >
                            <el-icon><Plus /></el-icon>
                          </el-button>
                        </div>
                        <!--历史库第一层是数据库第二层直接是表，库节点也可以有新增按钮-->
                        <div
                          v-else-if="
                            data.type === 'database' && data?.children[0]?.type != 'schema'
                          "
                          class="node-actions"
                          style="display: none"
                        >
                          <el-button
                            link
                            size="small"
                            title="新增表"
                            @click.stop="handleAddDirNode(data)"
                          >
                            <el-icon><Plus /></el-icon>
                          </el-button>
                        </div>
                      </div>
                    </template>
                  </el-tree>

                  <!-- 节点编辑对话框 -->
                  <el-dialog
                    v-model="editTableDialogVisible"
                    :title="isEditMode ? '修改表' : '新增表'"
                    width="40%"
                    :close-on-click-modal="false"
                    :close-on-press-escape="false"
                    draggable
                  >
                    <el-form
                      ref="editTableFormRef"
                      :model="editTableForm"
                      :rules="tableFormRules"
                      label-width="80px"
                    >
                      <el-form-item label="名称" prop="name">
                        <el-input v-model="editTableForm.name" placeholder="英文名，例如: user" />
                      </el-form-item>
                      <el-form-item label="别名">
                        <el-input
                          v-model="editTableForm.alias"
                          placeholder="中文名，例如: 用户表"
                        />
                      </el-form-item>
                      <el-form-item label="描述">
                        <el-input v-model="editTableForm.description" placeholder="描述" />
                      </el-form-item>
                      <el-form-item v-if="currentType === '2'" label="TAG标签">
                        <div class="w-full flex flex-wrap">
                          <div
                            v-for="(item, rIdx) in editTableForm.tagNames"
                            :key="`tag-row-${rIdx}`"
                            style="gap: 8px; width: 48%"
                            class="mb-[10px] mr-[10px]"
                          >
                            <div class="flex items-center w-full" style="gap: 8px">
                              <el-input
                                v-model="editTableForm.tagNames[rIdx]"
                                placeholder="仅支持英文与下划线"
                                class="w-full"
                              />
                              <el-icon
                                v-if="rIdx === editTableForm.tagNames.length - 1"
                                @click="addTag"
                              >
                                <Plus />
                              </el-icon>
                              <el-icon @click="removeTag(rIdx)"><Delete /></el-icon>
                            </div>
                          </div>
                        </div>
                      </el-form-item>
                    </el-form>
                    <template #footer>
                      <span class="dialog-footer">
                        <el-button @click="editTableDialogVisible = false">取消</el-button>
                        <el-button type="primary" @click="confirmEditTable">确定</el-button>
                      </span>
                    </template>
                  </el-dialog>
                </div>
              </div>
            </SplitArea>
            <SplitArea :size="80">
              <!-- 右侧内容区域 -->
              <div class="content-area h-full">
                <!-- Redis类型单文档展示（string、list、set、zset、hash） -->
                <div v-if="currentRedisData" class="redis-single-view">
                  <!-- String编辑页面 -->

                  <div v-if="currentRedisData.tabType === 'string'" class="string-editor-wrapper">
                    <div class="topInput flex">
                      <el-input
                        v-model="currentRedisData.stringKey"
                        placeholder="KeyName"
                        size="small"
                      >
                        <template #prefix>
                          <div class="string-tab-label">STRING</div>
                        </template>
                        <template #suffix>
                          <el-button
                            link
                            type="primary"
                            :icon="RefreshRight"
                            title="刷新"
                            @click="handleRefreshRedisData"
                          />
                          <el-button
                            link
                            type="primary"
                            :icon="DocumentCopy"
                            title="复制key"
                            @click="handleCopyKey(currentRedisData)"
                          />
                        </template>
                      </el-input>
                      <el-tooltip
                        v-if="currentRedisData.ttl < 0"
                        effect="light"
                        size="large"
                        content="过期时间"
                        class="ml-5px cursor-default"
                      >
                        <el-button class="ml-5px color-primary cursor-default">
                          <div class="i-svg:ttl w-[15px] h-[15px] mr-2px"></div>
                          永久
                        </el-button>
                      </el-tooltip>

                      <el-tooltip
                        v-else
                        class="ml-5px"
                        effect="light"
                        content="过期时间"
                        placement="top-start"
                      >
                        <el-button class="ml-5px color-primary cursor-default">
                          <div class="i-svg:ttl w-[15px] h-[15px] mr-2px"></div>
                          {{ currentRedisData.ttl }}s
                        </el-button>
                      </el-tooltip>
                    </div>

                    <div class="string-editor-field">
                      <div class="string-value-wrapper">
                        <el-input
                          v-model="currentRedisData.stringValue"
                          type="textarea"
                          :rows="10"
                          placeholder="请输入value"
                          class="string-editor-textarea"
                        />
                        <el-button
                          class="copy-value-btn"
                          link
                          type="primary"
                          :icon="DocumentCopy"
                          title="复制value"
                          @click="handleCopyValue(currentRedisData)"
                        />
                      </div>
                    </div>
                  </div>

                  <!--LIST SET ZET HASH 页面-->
                  <div
                    v-else-if="
                      currentRedisData.tabType === 'hash' ||
                      currentRedisData.tabType === 'zset' ||
                      currentRedisData.tabType === 'list' ||
                      currentRedisData.tabType === 'set'
                    "
                    class="listOrOther-editor-wrapper"
                  >
                    <div class="flex">
                      <el-input
                        v-model="currentRedisData.stringKey"
                        placeholder="KeyName"
                        size="small"
                      >
                        <template #prefix>
                          <div class="string-tab-label">
                            {{ currentRedisData.tabType.toUpperCase() }}
                          </div>
                        </template>
                        <template #suffix>
                          <el-button
                            link
                            type="primary"
                            :icon="RefreshRight"
                            title="刷新"
                            @click="handleRefreshRedisData"
                          />
                          <el-button
                            link
                            type="primary"
                            :icon="DocumentCopy"
                            title="复制key"
                            @click="handleCopyKey(currentRedisData)"
                          />
                        </template>
                      </el-input>
                      <el-tooltip
                        v-if="currentRedisData.ttl < 0"
                        effect="light"
                        size="large"
                        class="ml-5px cursor-default"
                        content="过期时间"
                      >
                        <el-button class="ml-5px color-primary cursor-default">
                          <div class="i-svg:ttl w-[15px] h-[15px] mr-2px"></div>
                          永久
                        </el-button>
                      </el-tooltip>
                      <el-tooltip v-else effect="light" content="过期时间" placement="top-start">
                        <el-button class="ml-5px color-primary cursor-default">
                          <div class="i-svg:ttl w-[15px] h-[15px] mr-2px"></div>
                          {{ currentRedisData.ttl }}s
                        </el-button>
                      </el-tooltip>
                    </div>

                    <div class="list-editor-field">
                      <!-- 表格 -->
                      <el-table
                        :data="currentRedisData.listItems || []"
                        class="list-table"
                        border
                        stripe
                        size="small"
                      >
                        <el-table-column prop="id" label="#" width="80" align="center">
                          <template #default="{ $index }">
                            {{ $index + 1 }}
                          </template>
                        </el-table-column>
                        <el-table-column
                          v-if="currentRedisData.tabType === 'hash'"
                          prop="key"
                          label="键"
                          width="auto"
                        >
                          <template #default="{ row }">
                            <span>{{ row.key }}</span>
                          </template>
                        </el-table-column>
                        <el-table-column prop="value" label="值" min-width="200">
                          <template #default="{ row }">
                            <span>{{ row.value }}</span>
                          </template>
                        </el-table-column>
                        <el-table-column
                          v-if="currentRedisData.tabType === 'zset'"
                          prop="score"
                          label="分数"
                          width="auto"
                          align="center"
                        >
                          <template #default="{ row }">
                            <span>{{ row.score }}</span>
                          </template>
                        </el-table-column>
                      </el-table>
                    </div>
                  </div>
                </div>

                <!-- Tab页面 -->
                <div v-else-if="activeTabs.length > 0" class="tab-container">
                  <el-tabs
                    v-model="activeTabId"
                    type="card"
                    closable
                    class="custom-tabs"
                    @tab-remove="(name: string | number) => handleTabRemove(String(name))"
                    @tab-click="handleTabClick"
                  >
                    <el-tab-pane
                      v-for="tab in activeTabs"
                      :key="tab.id"
                      :label="tab.name"
                      :name="tab.id"
                    >
                      <!-- 打开表：el-table表格（支持多单元格选择） -->
                      <div v-if="tab.tabType === 'open'" class="open-table-wrapper">
                        <div v-if="selectedTemplateInfo?.type === 2" class="table-header">
                          <div class="table-name">{{ getTableDisplayName(tab) }}</div>

                          <el-date-picker
                            v-if="selectedTemplateInfo?.type === 2"
                            v-model="dateRange"
                            type="datetimerange"
                            range-separator="至"
                            start-placeholder="开始时间"
                            end-placeholder="结束时间"
                            class="filter-select"
                            format="YYYY-MM-DD HH:mm:ss"
                            style="max-width: 400px"
                            @change="handleDateRangeChange"
                          />
                          <el-button type="primary" plain @click="handleTableSearch(tab)">
                            搜索
                          </el-button>
                          <div class="table-actions" style="display: none">
                            <el-button type="primary" plain @click="handleSaveOpenTable(tab)">
                              <div class="i-svg:save mr-5px w-[14px] h-[14px]"></div>
                              保存
                            </el-button>
                            <el-button type="primary" plain @click="handleAddRow(tab)">
                              <el-icon class="mr-5px"><Plus /></el-icon>
                              添加行
                            </el-button>
                            <el-button
                              type="primary"
                              :disabled="!canInsertRow"
                              plain
                              @click="handleInsertRow(tab)"
                            >
                              <div class="i-svg:common-insert mr-5px w-[14px] h-[14px]"></div>
                              插入行
                            </el-button>
                            <el-button
                              type="primary"
                              :disabled="!canDeleteRow"
                              plain
                              @click="handleDeleteRow(tab)"
                            >
                              <el-icon class="mr-5px"><Delete /></el-icon>
                              删除行
                            </el-button>
                          </div>
                        </div>
                        <div
                          class="custom-table-container"
                          @mousedown="handleTableMouseDown($event, tab.id)"
                          @mousemove="handleTableMouseMove($event, tab.id)"
                          @mouseup="handleTableMouseUp($event, tab.id)"
                          @mouseleave="handleTableMouseLeave(tab.id)"
                        >
                          <!-- 固定表头 -->
                          <div
                            :ref="(el) => setHeaderRef(el as HTMLElement | null, tab.id)"
                            class="custom-table-header-wrapper"
                            :class="{
                              'has-data': getTableOpenData(tab.id)?.length > 0,
                              'no-data':
                                !getTableOpenData(tab.id) || getTableOpenData(tab.id).length === 0,
                            }"
                          >
                            <table class="custom-table" :data-tab-id="tab.id">
                              <thead>
                                <tr>
                                  <th
                                    v-for="(column, colIndex) in getExcelColumns(tab.id)"
                                    :key="column.prop"
                                    :data-col-index="colIndex"
                                  >
                                    <div
                                      class="table-header-cell"
                                      style="cursor: pointer"
                                      @dblclick.stop="
                                        handleHeaderDoubleClick(column, tab.id, 'open')
                                      "
                                    >
                                      <div class="header-name">
                                        <div class="header-tag flex">
                                          <div>{{ column.name }}</div>
                                          <div
                                            v-if="column.isTag"
                                            class="i-svg:tagName w-[15px] h-[15px] ml-[5px]"
                                            color="#606266"
                                          ></div>
                                          <div
                                            v-if="column.isKey"
                                            class="i-svg:table-key w-[15px] h-[15px] ml-[5px]"
                                            color="#606266"
                                          ></div>
                                        </div>
                                        <div class="header-type">{{ column.type }}</div>
                                      </div>
                                    </div>
                                  </th>
                                </tr>
                              </thead>
                            </table>
                          </div>
                          <!-- 可滚动的表体 -->
                          <div
                            :ref="(el) => setBodyRef(el as HTMLElement | null, tab.id)"
                            class="custom-table-body-wrapper"
                            @scroll="handleCustomTableScroll($event, tab.id)"
                          >
                            <table class="custom-table" :data-tab-id="tab.id">
                              <tbody>
                                <tr
                                  v-for="(row, rowIndex) in getTableOpenData(tab.id)"
                                  :key="rowIndex"
                                  @dblclick="handleRowDoubleClick(row, tab.id, 'open')"
                                >
                                  <td
                                    v-for="(column, colIndex) in getExcelColumns(tab.id)"
                                    :key="column.prop"
                                    :class="{
                                      'selected-cell': isCellSelected(tab.id, rowIndex, colIndex),
                                      'row-selected': isRowSelected(tab.id, rowIndex),
                                    }"
                                    :data-row-index="rowIndex"
                                    :data-col-index="colIndex"
                                  >
                                    <div
                                      class="cell-content"
                                      @click.stop="
                                        handleCellClick(
                                          { row, $index: rowIndex },
                                          tab.id,
                                          column.prop
                                        )
                                      "
                                    >
                                      <div class="cell-text">
                                        {{ row[column.prop] || "" }}
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </div>
                        <!-- 分页组件 -->
                        <div class="table-pagination">
                          <Pagination
                            v-if="openTablePagination[tab.id]"
                            v-model:total="openTablePagination[tab.id].total"
                            v-model:page="openTablePagination[tab.id].page"
                            v-model:limit="openTablePagination[tab.id].limit"
                            :page-sizes="[10, 20, 50, 100]"
                            @pagination="(pagination) => handlePaginationChange(tab.id, pagination)"
                          />
                        </div>
                      </div>
                      <!-- 查询页面：SQL编辑器 -->
                      <div v-else-if="tab.tabType === 'query'" class="query-editor-wrapper">
                        <div class="query-toolbar">
                          <el-button type="primary" @click="handleRunQuery(tab)">
                            <div class="i-svg:running"></div>
                            运行
                          </el-button>
                        </div>
                        <Split
                          style="width: 100%; height: calc(100% - 48px)"
                          direction="vertical"
                          :gutter-size="16"
                        >
                          <SplitArea :size="50" :min-size="200">
                            <div class="query-editor-container">
                              <CodeMirror
                                :model-value="tab.queryContent || ''"
                                :options="{
                                  mode: 'text/x-sql',
                                  theme: 'default',
                                  lineNumbers: true,
                                  lineWrapping: true,
                                  indentUnit: 2,
                                  tabSize: 2,
                                  autofocus: false,
                                  placeholder: '请输入SQL查询语句...',
                                }"
                                class="query-codemirror"
                                @change="(value: string) => handleQueryContentChange(tab, value)"
                                @update:model-value="
                                  (value: string) => handleQueryContentChange(tab, value)
                                "
                              />
                            </div>
                          </SplitArea>
                          <SplitArea :size="50" :min-size="200">
                            <div class="query-results-tabs">
                              <el-tabs
                                v-model="tab.queryActiveTab"
                                type="card"
                                class="query-results-tabs-inner"
                              >
                                <el-tab-pane label="数据" name="data">
                                  <div
                                    v-if="tab.queryError || tab.queryResults"
                                    class="query-results-container"
                                  >
                                    <!-- 错误表格 -->
                                    <div v-if="tab.queryError" class="query-error-table">
                                      <el-table :data="[{ error: tab.queryError }]" border stripe>
                                        <el-table-column
                                          prop="error"
                                          label="错误信息"
                                          min-width="300"
                                        >
                                          <template #default="scope">
                                            <span style="color: var(--el-color-error)">
                                              {{ scope.row.error }}
                                            </span>
                                          </template>
                                        </el-table-column>
                                      </el-table>
                                    </div>
                                    <div
                                      v-else-if="tab.queryResults && tab.queryColumns"
                                      class="query-results-table"
                                    >
                                      <div class="query-results-header">
                                        <div class="query-results-title">查询结果</div>
                                        <div class="query-results-actions">
                                          <el-button
                                            type="primary"
                                            plain
                                            @click="handleSaveQueryResults(tab)"
                                          >
                                            <div
                                              class="i-svg:save mr-5px w-[14px]"
                                              color="#606266"
                                            ></div>
                                            保存
                                          </el-button>
                                          <el-button
                                            type="primary"
                                            plain
                                            @click="handleAddQueryRow(tab)"
                                          >
                                            <el-icon class="mr-5px"><Plus /></el-icon>
                                            添加行
                                          </el-button>
                                          <el-button
                                            type="primary"
                                            plain
                                            :disabled="!canDeleteQueryRow(tab)"
                                            @click="handleDeleteQueryRow(tab)"
                                          >
                                            <el-icon class="mr-5px"><Delete /></el-icon>
                                            删除行
                                          </el-button>
                                        </div>
                                      </div>
                                      <el-table
                                        :data="tab.queryResults"
                                        border
                                        class="query-results-el-table"
                                        @selection-change="
                                          (selection) =>
                                            handleQuerySelectionChange(tab.id, selection)
                                        "
                                        @row-dblclick="
                                          (row) => handleRowDoubleClick(row, tab.id, 'query')
                                        "
                                      >
                                        <el-table-column type="selection" width="55" />
                                        <el-table-column
                                          v-for="(column, colIndex) in tab.queryColumns"
                                          :key="column.prop"
                                          :prop="column.prop"
                                          :label="column.name"
                                          min-width="120"
                                        >
                                          <template #header>
                                            <div
                                              class="query-table-header-cell"
                                              style="cursor: pointer"
                                              @dblclick.stop="
                                                handleHeaderDoubleClick(column, tab.id, 'query')
                                              "
                                            >
                                              {{ column.name }}
                                            </div>
                                          </template>
                                          <template #default="scope">
                                            <div
                                              :class="{
                                                'cell-content': true,
                                              }"
                                              :data-row-index="scope.$index"
                                              :data-col-index="colIndex"
                                            >
                                              <!-- 编辑模式 -->
                                              <el-input
                                                v-if="
                                                  isEditingQueryCell(
                                                    tab.id,
                                                    scope.$index,
                                                    column.prop
                                                  )
                                                "
                                                v-model="scope.row[column.prop]"
                                                class="cell-input"
                                                size="small"
                                                @focus="handleCellInputFocus($event)"
                                                @blur="
                                                  handleQueryCellEditBlur(
                                                    scope,
                                                    tab.id,
                                                    column.prop
                                                  )
                                                "
                                                @keyup.enter="
                                                  handleQueryCellEditBlur(
                                                    scope,
                                                    tab.id,
                                                    column.prop
                                                  )
                                                "
                                                @keyup.esc="handleQueryCellEditCancel(tab.id)"
                                              />
                                              <!-- 显示模式 -->
                                              <div
                                                v-else
                                                class="cell-text"
                                                @click.stop="
                                                  handleQueryCellDoubleClick(
                                                    scope,
                                                    tab.id,
                                                    column.prop
                                                  )
                                                "
                                              >
                                                {{ scope.row[column.prop] || "" }}
                                              </div>
                                            </div>
                                          </template>
                                        </el-table-column>
                                      </el-table>
                                    </div>
                                  </div>
                                  <div v-else class="query-results-empty">
                                    <el-empty description="执行查询后结果将显示在这里" />
                                  </div>
                                </el-tab-pane>
                                <el-tab-pane label="信息" name="info">
                                  <div
                                    v-if="tab.queryInfo || tab.queryError"
                                    class="query-info-container"
                                  >
                                    <el-descriptions :column="1" border>
                                      <el-descriptions-item label="执行时间">
                                        {{ tab.queryInfo?.executedAt || "-" }}
                                      </el-descriptions-item>
                                      <el-descriptions-item label="耗时">
                                        {{
                                          tab.queryInfo?.executionTime
                                            ? `${tab.queryInfo.executionTime}ms`
                                            : "-"
                                        }}
                                      </el-descriptions-item>
                                      <el-descriptions-item label="行数">
                                        {{
                                          tab.queryInfo?.rowCount ??
                                          (tab.queryError ? "-" : tab.queryResults?.length || 0)
                                        }}
                                      </el-descriptions-item>
                                      <el-descriptions-item label="列数">
                                        {{
                                          tab.queryInfo?.columnCount ??
                                          (tab.queryError ? "-" : tab.queryColumns?.length || 0)
                                        }}
                                      </el-descriptions-item>
                                      <el-descriptions-item label="状态">
                                        <el-tag :type="tab.queryError ? 'danger' : 'success'">
                                          {{ tab.queryError ? "错误" : "成功" }}
                                        </el-tag>
                                      </el-descriptions-item>
                                      <el-descriptions-item v-if="tab.queryError" label="错误信息">
                                        <span style="color: var(--el-color-error)">
                                          {{ tab.queryError }}
                                        </span>
                                      </el-descriptions-item>
                                      <el-descriptions-item label="SQL语句">
                                        <pre class="query-sql-preview">{{
                                          tab.queryContent || "-"
                                        }}</pre>
                                      </el-descriptions-item>
                                    </el-descriptions>
                                  </div>
                                  <div v-else class="query-results-empty">
                                    <el-empty description="执行查询后信息将显示在这里" />
                                  </div>
                                </el-tab-pane>
                              </el-tabs>
                            </div>
                          </SplitArea>
                        </Split>
                      </div>
                    </el-tab-pane>
                  </el-tabs>
                </div>

                <!-- 空状态 -->
                <div v-else class="empty-state">
                  <el-empty description="请选择左侧的树节点进行编辑" />
                </div>
              </div>
            </SplitArea>
          </Split>
        </div>
      </div>
    </el-card>
    <!-- 行信息弹窗 -->
    <el-dialog
      v-model="rowInfoDialogVisible"
      title="行信息详情"
      width="60%"
      :close-on-click-modal="false"
      draggable
    >
      <div class="row-info-grid">
        <div v-for="(value, key) in currentRowData" :key="key" class="row-info-item">
          <div class="row-info-label">
            <span>{{ key }}</span>
            <div
              v-if="currentRowPrimaryKeys.has(key)"
              class="i-svg:table-key w-[15px] h-[15px]"
              color="#606266"
            ></div>
          </div>
          <div class="row-info-value">
            {{ value !== null && value !== undefined ? String(value) : "-" }}
          </div>
        </div>
      </div>
      <template #footer>
        <span class="dialog-footer mt-10px">
          <el-button type="primary" size="small" @click="rowInfoDialogVisible = false">
            关闭
          </el-button>
        </span>
      </template>
    </el-dialog>
    <!-- 表头信息弹窗 -->
    <el-dialog
      v-model="headerInfoDialogVisible"
      title="表头信息详情"
      width="50%"
      :close-on-click-modal="false"
      draggable
    >
      <el-descriptions :column="2" border>
        <el-descriptions-item label="字段名">
          {{ currentHeaderData.name || "-" }}
        </el-descriptions-item>
        <el-descriptions-item label="数据类型">
          {{ currentHeaderData.type || "-" }}
        </el-descriptions-item>
        <el-descriptions-item label="字段描述">
          {{ currentHeaderData.description || "-" }}
        </el-descriptions-item>
        <el-descriptions-item label="是否主键">
          <el-tag :type="currentHeaderData.isKey ? 'success' : 'info'">
            {{ currentHeaderData.isKey ? "是" : "否" }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="是否可为空">
          <el-tag :type="currentHeaderData.isNullable ? 'warning' : 'danger'">
            {{ currentHeaderData.isNullable ? "是" : "否" }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item v-if="currentHeaderData.isTag !== undefined" label="是否标签">
          <el-tag :type="currentHeaderData.isTag ? 'success' : 'info'">
            {{ currentHeaderData.isTag ? "是" : "否" }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item
          v-if="currentHeaderData.length !== undefined && currentHeaderData.length !== null"
          label="长度"
        >
          {{ currentHeaderData.length }}
        </el-descriptions-item>
      </el-descriptions>
      <template #footer>
        <span class="dialog-footer mt-10px">
          <el-button type="primary" size="small" @click="headerInfoDialogVisible = false">
            关闭
          </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, reactive, nextTick, onUnmounted, watch } from "vue";
import { ElMessageBox } from "element-plus";
import { showNotification } from "@/utils/notification";
import { Plus, Delete, Edit, DocumentCopy, RefreshRight, Search } from "@element-plus/icons-vue";
import TemplateAPI from "@/api/resource/template.api";
import TenantAPI from "@/api/system/tenant.api";
import DeviceAPI from "@/api/device/device.api";
import Pagination from "@/components/Pagination/index.vue";
import CodeMirror from "codemirror-editor-vue3";
import "codemirror/mode/sql/sql.js";
import "codemirror/lib/codemirror.css";

// 类型定义
interface TreeNode {
  id: string;
  name: string;
  alias?: string;
  type: string;
  description: string;
  children?: TreeNode[];
  fields?: TableField[]; // 添加字段数据存储
  tagNames?: string[]; // 可选：表的标签集合
  typeName?: string; // keyInfo 的类型名称，用于区分图标
  keyName?: string; // keyInfo 的显示名称
}

interface QueryColumn {
  prop: string;
  name: string;
  type?: string;
}

interface ListItem {
  id: string;
  value: string;
  score?: number; // zset 类型的分数
  key?: string; // hash 类型的键
}

interface TabItem {
  id: string;
  name: string;
  type: string;
  tabType?: "open" | "query" | "string" | "hash" | "zset" | "list" | "set"; // 打开表、查询页面、string编辑页面或其他Redis类型
  queryContent?: string; // 查询页面的SQL内容
  queryResults?: any[]; // 查询结果数据
  queryError?: string; // 查询错误信息
  queryColumns?: QueryColumn[]; // 查询结果的列定义
  queryInfo?: {
    executionTime?: number; // 执行时间（毫秒）
    rowCount?: number; // 行数
    columnCount?: number; // 列数
    executedAt?: string; // 执行时间
  }; // 查询信息
  queryActiveTab?: string; // 查询结果区域的激活tab（data/info）
  stringKey?: string; // string类型的key
  stringValue?: string; // string类型的value
  stringDataId?: string; // string类型的数据ID
  listItems?: ListItem[]; // list/set/zset/hash 类型的数据项
  listDataId?: string; // list/set/zset/hash 类型的数据ID
  filterMode?: string; // 筛选模式：全文匹配等
  ttl?: any;
}

interface TableField {
  id: string | number;
  name: string;
  type: string;
  length?: string | number;
  isKey?: boolean;
  isNullable?: boolean;
  description: string;
  dataType?: number;
  isIndex?: boolean;
  isTag?: boolean;
}

const treeRef = ref();
const selectedNode = ref<TreeNode | null>(null);
const activeTabs = ref<TabItem[]>([]);
const activeTabId = ref("");
const treeSearchKeyword = ref("");

// 单文档展示的Redis类型数据（string、list、set、zset、hash）
const currentRedisData = ref<TabItem | null>(null);

// 搜索条件相关
const selectedTenant = ref<string | number | undefined>();
const selectedDevice = ref<string | number | undefined>();
const selectedTemplate = ref<string | undefined>(); // 存储模板名字，用于显示
const selectedTemplateInfo = ref<{ type: number; name: string } | undefined>(); // 存储完整的模板信息
const dateRange = ref<any>(null);
const startTime = ref<string>("");
const endTime = ref<string>("");

// 选择器选项数据
const tenantOptions = ref<Array<{ label: string; value: string | number }>>([]);
const deviceOptions = ref<Array<{ label: string; value: string | number }>>([]);
const templateOptions = ref<Array<{ label: string; value: string; type: number; name: string }>>(
  []
);

// 加载租户选项
async function loadTenantOptions() {
  try {
    const res = await TenantAPI.getPage({ page: 1, pageSize: 200 });
    if (res?.result) {
      tenantOptions.value = res.result.map((item) => ({
        label: item.tenantName || "",
        value: item.id || "",
      }));
    }
  } catch (error) {
    console.error("加载租户选项失败:", error);
  }
}

// 加载设备选项
async function loadDeviceOptions(tenantId?: string | number) {
  if (!tenantId) {
    deviceOptions.value = [];
    return;
  }
  try {
    const res = await DeviceAPI.get({
      page: 1,
      pageSize: 10000,
      productId: 0,
      status: [],
      tenantId: Number(tenantId),
    });
    if (res?.list) {
      deviceOptions.value = res.list.map((item: any) => ({
        label: item.deviceName || item.deviceDesc,
        value: item.deviceKey || "",
      }));
    }
  } catch (error) {
    console.error("加载设备选项失败:", error);
  }
}

// 加载模板选项
async function loadTemplateOptions(deviceId?: string | number) {
  if (!deviceId) {
    templateOptions.value = [];
    return;
  }
  try {
    const res = await TemplateAPI.getDeviceBindInfo({
      deviceId: String(deviceId),
    });
    console.log(res);
    if (res?.templates && res.templates.length > 0) {
      templateOptions.value = res.templates.map((item: any) => ({
        label: item.name,
        value: item.name, // 使用名字作为 value
        type: item.type,
        name: item.name,
      }));
    }
  } catch (error) {
    console.error("加载模板选项失败:", error);
  }
}

// 租户选择变化
function handleTenantChange(value: string | number | undefined) {
  selectedTenant.value = value;
  // 清空设备和模板选择
  selectedDevice.value = undefined;
  selectedTemplate.value = undefined;
  selectedTemplateInfo.value = undefined;
  deviceOptions.value = [];
  templateOptions.value = [];
  // 加载设备选项
  if (value) {
    loadDeviceOptions(value);
  }
}

// 设备选择变化
function handleDeviceChange(value: string | number | undefined) {
  selectedDevice.value = value;
  // 清空模板选择
  selectedTemplate.value = undefined;
  selectedTemplateInfo.value = undefined;
  templateOptions.value = [];
  // 加载模板选项
  if (value) {
    loadTemplateOptions(value);
  }
}

// 模板选择变化
function handleTemplateChange(value: string | undefined) {
  selectedTemplate.value = value;

  // 清空所有已打开的 tab 页面，因为模板已切换
  const allTabIds = activeTabs.value.map((tab) => tab.id);
  activeTabs.value = [];
  activeTabId.value = "";
  currentRedisData.value = null;

  // 清理所有 tab 相关的数据
  allTabIds.forEach((tabId) => {
    delete openTableDataMap.value[tabId];
    delete openTablePagination.value[tabId];
    delete openTableSelection.value[tabId];
    delete openTableSelectedRows.value[tabId];
    delete isSelecting.value[tabId];
    delete currentEditingCell.value[tabId];
    delete queryEditingCell.value[tabId];
    delete querySelectedRows.value[tabId];

    // 清理编辑相关的原始值
    Object.keys(editingOriginalValue.value).forEach((key) => {
      if (key.startsWith(`${tabId}-`)) {
        delete editingOriginalValue.value[key];
      }
    });

    // 清理查询编辑状态
    Object.keys(queryEditingOriginalValue.value).forEach((key) => {
      if (key.startsWith(`${tabId}-`)) {
        delete queryEditingOriginalValue.value[key];
      }
    });
  });

  // 根据名字找到对应的模板信息
  if (value) {
    const template = templateOptions.value.find((item) => item.name === value);
    if (template) {
      selectedTemplateInfo.value = {
        type: template.type,
        name: template.name,
      };
      // 如果不是 type 2，清空时间范围
      if (template.type !== 2) {
        dateRange.value = null;
        startTime.value = "";
        endTime.value = "";
      }
    }
  } else {
    selectedTemplateInfo.value = undefined;
    dateRange.value = null;
    startTime.value = "";
    endTime.value = "";
  }
}

// 时间范围变化处理
function handleDateRangeChange(value: any) {
  if (value && Array.isArray(value) && value.length === 2) {
    // 将时间转换为 ISO 8601 格式
    const start = new Date(value[0]).toISOString();
    const end = new Date(value[1]).toISOString();
    startTime.value = start;
    endTime.value = end;
    console.log("时间范围:", { startTime: start, endTime: end });
  } else {
    startTime.value = "";
    endTime.value = "";
  }
}

// 搜索
// 存表头
const openTableHeaderMap = ref<Record<string, any[]>>({});
async function handleSearch() {
  // 验证必填项
  if (!selectedTenant.value) {
    showNotification("请选择所属租户", { type: "warning" });
    return;
  }
  if (!selectedDevice.value) {
    showNotification("请选择设备", { type: "warning" });
    return;
  }
  if (!selectedTemplateInfo.value) {
    showNotification("请选择模板", { type: "warning" });
    return;
  }

  // 清空所有已打开的 tab 页面，因为搜索条件已切换
  const allTabIds = activeTabs.value.map((tab) => tab.id);
  activeTabs.value = [];
  activeTabId.value = "";

  // 清理所有 tab 相关的数据
  allTabIds.forEach((tabId) => {
    delete openTableDataMap.value[tabId];
    delete openTablePagination.value[tabId];
    delete openTableSelection.value[tabId];
    delete openTableSelectedRows.value[tabId];
    delete isSelecting.value[tabId];
    delete currentEditingCell.value[tabId];
    delete queryEditingCell.value[tabId];
    delete querySelectedRows.value[tabId];

    // 清理编辑相关的原始值
    Object.keys(editingOriginalValue.value).forEach((key) => {
      if (key.startsWith(`${tabId}-`)) {
        delete editingOriginalValue.value[key];
      }
    });

    // 清理查询编辑状态
    Object.keys(queryEditingOriginalValue.value).forEach((key) => {
      if (key.startsWith(`${tabId}-`)) {
        delete queryEditingOriginalValue.value[key];
      }
    });
  });

  const tree = await DeviceAPI.getDeviceTreeByTemplateNameAndDeviceId({
    deviceId: String(selectedDevice.value),
    templateName: selectedTemplateInfo.value?.name || "",
  });
  //tree.fieldsMap 存的是当前表的字段map
  //tree.fieldsMap 是一个对象，遍历这个对象，key是id ,value 取fields openTableHeaderMap
  treeData.value[0] = tree;
  if (tree && (tree as any).fieldsMap) {
    Object.entries((tree as any).fieldsMap).forEach(([key, value]: [string, any]) => {
      if (value && value.fields && Array.isArray(value.fields)) {
        openTableHeaderMap.value[key] = value.fields;
      }
    });
  }

  //默认点击第0张表，也就是fieldsMap 第一个对象，不让右边表格直接是空 相当于执行handleNodeClick第1张表

  //缓存库要重新组织树结构
  if (selectedTemplateInfo.value.type === 3) {
    const treeHuancun = await DeviceAPI.getCdbData({
      deviceId: String(selectedDevice.value),
      data_id: String(treeData.value[0].id),
    });

    // 递归处理节点，将节点的 keyInfos 转换为树节点并合并到 children 中
    // 返回处理后的节点数组（如果节点 name 为空，则跳过该节点，但保留其子节点）
    const processNode = (node: any, parentId: string, index: number = 0): TreeNode[] => {
      const nodeName = node.name || "";
      const children = node.children || [];
      const keyInfos = node.keyInfos || [];

      // 将 keyInfos 转换为树节点，过滤掉 name 为空的
      const keyInfoNodes: TreeNode[] = keyInfos
        .filter((keyInfo: any) => keyInfo.name || keyInfo.keyName)
        .map((keyInfo: any, keyIndex: number) => ({
          id: `keyInfo_${node.id || parentId}_${keyIndex}`,
          name: keyInfo.name || keyInfo.keyName || "",
          keyName: keyInfo.keyName,
          type: keyInfo.typeName,
          typeName: keyInfo.typeName,
          description: "",
        }));

      // 递归处理 children 中的每个子节点，并扁平化结果（跳过 name 为空的节点）
      const processedChildren: TreeNode[] = [];
      children.forEach((child: any, childIndex: number) => {
        const childResults = processNode(child, node.id || parentId, childIndex);
        processedChildren.push(...childResults);
      });

      // 如果当前节点 name 为空，直接返回其子节点（提升子节点到父级）
      if (!nodeName) {
        return [...processedChildren, ...keyInfoNodes];
      }

      // 如果节点 name 不为空，创建节点并包含子节点
      const processedNode: TreeNode = {
        id: node.id || `node_${parentId}_${index}`,
        name: nodeName,
        type: node.type || "",
        description: node.description || "",
      };

      // 合并处理后的 children 和 keyInfos
      if (processedChildren.length > 0 || keyInfoNodes.length > 0) {
        processedNode.children = [...processedChildren, ...keyInfoNodes];
      }

      return [processedNode];
    };

    // 处理 keyTree 结构（可能是 keyTree 属性，也可能是直接返回的结构）
    const keyTreeData = treeHuancun?.keyTree || treeHuancun;
    if (keyTreeData) {
      const children = keyTreeData.children || [];
      const keyInfos = keyTreeData.keyInfos || [];

      // 将 keyInfos 转换为树节点，过滤掉 name 为空的
      const keyInfoNodes: TreeNode[] = keyInfos
        .filter((keyInfo: any) => keyInfo.name || keyInfo.keyName)
        .map((keyInfo: any, keyIndex: number) => ({
          id: `keyInfo_${treeData.value[0].id}_${keyIndex}`,
          name: keyInfo.name || keyInfo.keyName || "",
          keyName: keyInfo.keyName,
          type: keyInfo.typeName,
          typeName: keyInfo.typeName,
        }));

      // 递归处理 children 中的每个子节点（processNode 现在返回数组，需要扁平化）
      const processedChildren: TreeNode[] = [];
      children.forEach((child: any, childIndex: number) => {
        const childResults = processNode(child, treeData.value[0].id, childIndex);
        processedChildren.push(...childResults);
      });

      // 合并处理后的 children 和 keyInfos，追加到现有的 children 后面
      const existingChildren = treeData.value[0].children || [];
      treeData.value[0].children = [...existingChildren, ...processedChildren, ...keyInfoNodes];
    }
    console.log(treeHuancun);
  }

  // 默认点击第1个子节点的表，不让右边表格直接是空
  await nextTick(() => {
    // 递归查找第一个表节点
    const findFirstTableNode = (nodes: TreeNode[]): TreeNode | null => {
      for (const node of nodes) {
        // 如果当前节点是表节点，直接返回
        if (
          node.type === "表" ||
          node.type === "list" ||
          node.type === "set" ||
          node.type === "zset" ||
          node.type === "hash" ||
          node.type === "string"
        ) {
          return node;
        }
        // 如果有子节点，递归查找
        if (node.children && node.children.length > 0) {
          const found = findFirstTableNode(node.children);
          if (found) {
            return found;
          }
        }
      }
      return null;
    };

    // 从 treeData 中查找第一个表节点
    if (treeData.value && treeData.value.length > 0) {
      const firstTableNode = findFirstTableNode(treeData.value);
      if (firstTableNode) {
        // 自动点击第一个表节点
        handleNodeClick(firstTableNode);
      }
    }
  });
}
const queryCounter = ref(0); // 查询页面计数器
// 按 tab 维护选中行

// 树形数据
const treeData = ref<TreeNode[]>([]);

// 打开表的数据映射（Excel风格）
const openTableDataMap = ref<Record<string, any[]>>({});

// 打开表的分页信息（每个 tab 对应自己的分页信息）
interface TablePagination {
  page: number;
  limit: number;
  total: number;
}
const openTablePagination = ref<Record<string, TablePagination>>({});

// 表格最大高度（统一计算，所有表格共用）
const tableMaxHeight = ref<number>(500);

const headerRefs = ref<Record<string, HTMLElement>>({});
const bodyRefs = ref<Record<string, HTMLElement>>({});

// 打开表的选中行索引（每个 tab 对应选中的行索引数组）
const openTableSelectedRows = ref<Record<string, number[]>>({});

// 打开表的选择状态（每个tab的选择范围）
interface SelectionRange {
  startRow: number;
  startCol: number;
  endRow: number;
  endCol: number;
}
const openTableSelection = ref<Record<string, SelectionRange | null>>({});
const isSelecting = ref<Record<string, boolean>>({});
const currentEditingCell = ref<Record<string, { rowIndex: number; colKey: string } | null>>({});
const editingOriginalValue = ref<Record<string, any>>({});
// 查询结果表格编辑状态
const queryEditingCell = ref<Record<string, { rowIndex: number; colKey: string } | null>>({});
const queryEditingOriginalValue = ref<Record<string, any>>({});
// 查询结果表格选中的行（每个 tab 对应选中的行数组）
const querySelectedRows = ref<Record<string, any[]>>({});

// 行信息弹窗相关
const rowInfoDialogVisible = ref(false);
const currentRowData = ref<Record<string, any>>({});
const currentRowPrimaryKeys = ref<Set<string>>(new Set()); // 存储主键字段名

// 表头信息弹窗相关
const headerInfoDialogVisible = ref(false);
const currentHeaderData = ref<Record<string, any>>({});

// 右键菜单
const contextMenu = reactive({
  visible: false,
  x: 0,
  y: 0,
  node: null as TreeNode | null,
});

// 树形组件属性
const treeProps = {
  children: "children",
  label: "name",
};

// 计算属性

// 获取节点图标
const getNodeIcon = (data: any) => {
  if (data?.isKey && data?.isKey === true) {
    return "table-key";
  }
  if (data?.isIndex && data?.isIndex === true) {
    return "isIndex";
  }
  if (data?.isTag && data?.isTag === true) {
    return "tagName";
  }
  // keyInfo 节点根据 typeName 显示图标

  const iconMap: Record<string, string> = {
    表: "table",
    数据库: "tenant-bind-source",
    模式: "schema",
    字段: "table-fields",
    缓存数据库: "redis",
    关系数据库: "postgres",
    时序数据库: "influxdb",
    string: "common-s-filled",
    zset: "common-z-filled",
    set: "common-e-filled",
    list: "common-l-filled",
    hash: "common-h-filled",
  };
  return iconMap[data.type] || "directory";
};

// 树节点过滤方法
const filterNode = (value: string, data: any) => {
  if (!value) return true;
  const keyword = value.toLowerCase().trim();
  if (!keyword) return true;

  // 搜索节点名称
  const nodeName = (data.name || "").toLowerCase();
  // 搜索 keyName（Redis 类型的 key）
  const keyName = (data.keyName || "").toLowerCase();
  // 搜索描述
  const description = (data.description || "").toLowerCase();
  // 搜索别名
  const alias = (data.alias || "").toLowerCase();

  // 模糊匹配：只要任一字段包含关键词就显示
  return (
    nodeName.includes(keyword) ||
    keyName.includes(keyword) ||
    description.includes(keyword) ||
    alias.includes(keyword)
  );
};

// 加载表格数据
async function loadTableData(data: TreeNode, page: number = 1, pageSize: number = 20) {
  if (!selectedTemplateInfo.value || !selectedDevice.value) {
    showNotification("请先选择设备和模板", { type: "warning" });
    return;
  }

  const templateType = selectedTemplateInfo.value.type;
  const dataId = data.id;

  // 获取当前tab的分页信息，如果没有则初始化
  if (!openTablePagination.value[data.id]) {
    openTablePagination.value[data.id] = {
      page,
      limit: pageSize,
      total: 0,
    };
  } else {
    openTablePagination.value[data.id].page = page;
    openTablePagination.value[data.id].limit = pageSize;
  }

  // 根据页码决定是否返回总数：page >= 2 时传 false，其他情况传 true
  const returnTotal = page >= 2 ? false : true;

  // 基础请求参数（所有接口共有）
  const baseParams = {
    dataId,
    page,
    pageSize,
    returnTotal,
  };

  try {
    let response: any;

    switch (templateType) {
      case 1: // 关系数据库
        response = await DeviceAPI.getRdbData(baseParams);
        break;
      case 2: // 时序数据库
        if (!startTime.value || !endTime.value) {
          showNotification("时序数据库需要选择时间范围", { type: "warning" });
          return;
        }
        response = await DeviceAPI.getTsdbData({
          ...baseParams,
          start_time: startTime.value,
          end_time: endTime.value,
        });
        break;
      case 3: // 缓存库
        response = await DeviceAPI.getCdbData(baseParams);
        break;
      default:
        showNotification("未知的模板类型", { type: "warning" });
        return;
    }

    // 将返回的数据存储到 openTableDataMap
    let tableData: any[] = [];
    let total = 0;

    if (response?.datas && Array.isArray(response.datas)) {
      tableData = response.datas.map((item: any) => {
        return {
          ...item?.fieldsMap,
          ...item?.values,
          timestamp: item.timestamp,
          ...item?.tagsMap,
        };
      });
      // 只有在返回总数时才更新，否则保持之前的总数
      if (returnTotal) {
        total = response.total || 0;
      } else {
        // 如果不是第一页，保持之前的总数
        total = openTablePagination.value[data.id]?.total || 0;
      }
    }

    openTableDataMap.value[data.id] = tableData;

    // 更新分页信息
    if (openTablePagination.value[data.id]) {
      openTablePagination.value[data.id].total = total;
    }

    // 数据加载完成后，同步表头和表体宽度，并重新计算表格高度
    await nextTick(() => {
      syncCustomTableWidth(data.id);
      calculateTableHeight();
    });
  } catch (error: any) {
    console.error("加载表格数据失败:", error);
    showNotification(error?.message || "加载表格数据失败", { type: "error" });
    openTableDataMap.value[data.id] = [];
    if (openTablePagination.value[data.id]) {
      openTablePagination.value[data.id].total = 0;
    }
  }
}

// 处理分页变化
function handlePaginationChange(tabId: string, pagination: { page: number; limit: number }) {
  const tab = activeTabs.value.find((t) => t.id === tabId);
  if (!tab) return;

  const node = findNodeById(treeData.value, tabId);
  if (!node) return;

  loadTableData(node, pagination.page, pagination.limit);
}

// 处理树节点点击 - 现在只选中节点，不自动打开tab
// 防双击：记录上次点击的时间和节点
let lastClickTime = 0;
let lastClickNodeId: string | null = null;
const CLICK_INTERVAL = 300; // 300ms 内的重复点击视为双击，忽略

const handleNodeClick = async (data: TreeNode) => {
  const now = Date.now();
  const timeSinceLastClick = now - lastClickTime;

  // 如果是短时间内点击同一个节点，忽略这次点击
  if (timeSinceLastClick < CLICK_INTERVAL && lastClickNodeId === data.id) {
    return;
  }

  // 更新记录
  lastClickTime = now;
  lastClickNodeId = data.id;

  selectedNode.value = data;
  //表格的数据根据selectedTemplateInfo.type 从接口请求，1代表关系数据库(读deviceApi.getRdbData) 2代表时序数据库，3代表缓存库
  //右边打开类似于处理redis的string 右边是string界面
  if (data.typeName === "string" && data.keyName) {
    await handleOpenString(data);
    return;
  }
  //重新点击树节点要是有开始时间和结束时间要重新清空
  if (selectedTemplateInfo.value && selectedTemplateInfo.value.type === 2) {
    dateRange.value = null;
    startTime.value = "";
    endTime.value = "";
  }
  // 处理其他Redis类型（list、set、zset、hash）
  if (
    (data.typeName === "list" ||
      data.typeName === "set" ||
      data.typeName === "zset" ||
      data.typeName === "hash") &&
    data.keyName
  ) {
    await handleOpenListType(data);
    return;
  }
  // 点击其他类型节点时，清除单文档展示数据
  currentRedisData.value = null;
  //点击节点默认打开表
  await handleOpenTable(data);
};

// 处理树节点右键菜单
const handleTreeNodeContextMenu = (event: MouseEvent, data: TreeNode) => {
  if (data.type !== "table") return;

  contextMenu.visible = true;
  contextMenu.x = event.clientX;
  contextMenu.y = event.clientY;
  contextMenu.node = data;

  // 点击其他地方关闭菜单
  const closeMenu = () => {
    contextMenu.visible = false;
    document.removeEventListener("click", closeMenu);
  };
  setTimeout(() => {
    document.addEventListener("click", closeMenu);
  }, 0);
};

// 打开string编辑界面（单文档展示）
const handleOpenString = async (data: TreeNode) => {
  if (!data || data.typeName !== "string" || !data.keyName) return;
  contextMenu.visible = false;

  // 获取string的值
  let stringValue = "";
  let ttl = "";
  try {
    const res = await DeviceAPI.getRedisKeyValue({
      keyNames: [data.keyName],
      dataId: treeData.value[0].id,
    });
    const { valueMap } = res;

    if (valueMap && data.keyName && valueMap[data.keyName]) {
      stringValue = valueMap[data.keyName]?.stringValue?.value || "";
      ttl = valueMap[data.keyName]?.ttl;
    }
  } catch (error) {
    console.error("获取string值失败:", error);
  }
  // 设置单文档展示数据
  currentRedisData.value = {
    id: data.id,
    name: data.keyName || data.name,
    type: data.typeName || "string",
    tabType: "string",
    stringKey: data.keyName,
    stringValue,
    stringDataId: treeData.value[0].id,
    ttl,
  };
};

// 打开list/set/zset/hash类型编辑界面
const handleOpenListType = async (data: TreeNode) => {
  if (
    !data ||
    (data.typeName !== "list" &&
      data.typeName !== "set" &&
      data.typeName !== "zset" &&
      data.typeName !== "hash") ||
    !data.keyName
  ) {
    return;
  }
  contextMenu.visible = false;

  try {
    const res = await DeviceAPI.getRedisKeyValue({
      keyNames: [data.keyName],
      dataId: treeData.value[0].id,
    });
    const { valueMap } = res;
    let listItems: ListItem[] = [];
    let ttl: string | number = "";

    if (valueMap && data.keyName && valueMap[data.keyName]) {
      const valueData = valueMap[data.keyName];
      ttl = valueData.ttl || "";

      // 根据不同类型处理数据
      switch (data.typeName) {
        case "zset":
          // zset: { zsetValue: { items: [{ member, score }] } }
          if (valueData.zsetValue?.items) {
            listItems = valueData.zsetValue.items.map((item: any, index: number) => ({
              id: `zset_${index}`,
              value: item.member || "",
              score: item.score,
            }));
          }
          break;
        case "hash":
          // hash: { hashValue: { kv: { field:0, field:1, ... } } }
          if (valueData.hashValue?.kv) {
            const kv = valueData.hashValue.kv;
            listItems = Object.entries(kv).map(([key, value], index) => ({
              id: `hash_${index}`,
              value: String(value),
              key: String(key),
            }));
          }
          break;
        case "list":
          console.log(valueData, "valueData");
          if (valueData.listValue.values && Array.isArray(valueData.listValue.values)) {
            listItems = valueData.listValue.values.map((value: any, index: number) => ({
              id: `list_${index}`,
              value: String(value),
            }));
          }
          break;
        case "set":
          if (valueData.setValue.members && Array.isArray(valueData.setValue.members)) {
            listItems = valueData.setValue.members.map((member: any, index: number) => ({
              id: `set_${index}`,
              value: String(member),
            }));
          }
          break;
      }
    }

    currentRedisData.value = {
      id: data.id,
      name: data.keyName || data.name,
      type: data.typeName || "",
      listItems,
      ttl,
      tabType: (data.typeName as "hash" | "zset" | "list" | "set") || "set",
      stringKey: data.keyName,
      listDataId: treeData.value[0].id,
      filterMode: "全文匹配",
    };
  } catch (error) {
    console.error("获取数据失败:", error);
    showNotification("获取数据失败", { type: "error" });
  }
};

// 打开表
const handleOpenTable = async (data: TreeNode) => {
  if (!data || data.type !== "表") return;
  contextMenu.visible = false;

  // 检查是否已经存在该打开表tab
  const existingTab = activeTabs.value.find((tab) => tab.id === data.id && tab.tabType === "open");
  if (existingTab) {
    // 如果tab已存在，直接激活它，不创建新的
    activeTabId.value = existingTab.id;
    // 如果是历史库（type === 2），数据可能还没加载，这里不返回，让用户可以继续操作
    // 如果是其他类型且数据已存在，则返回
    if (
      selectedTemplateInfo.value &&
      selectedTemplateInfo.value.type !== 2 &&
      openTableDataMap.value[existingTab.id]
    ) {
      return;
    }
    // 如果是历史库或数据不存在，继续执行，但不创建新tab
    if (
      selectedTemplateInfo.value &&
      selectedTemplateInfo.value.type !== 2 &&
      !openTableDataMap.value[existingTab.id]
    ) {
      // 非历史库且数据不存在，重新加载数据
      await loadTableData(data);
    }
    return;
  }

  // 创建新的打开表tab
  const newTab: TabItem = {
    id: data.id,
    name: data.name,
    type: data.type,
    tabType: "open",
  };

  activeTabs.value.push(newTab);
  activeTabId.value = newTab.id;

  // 加载表格数据
  if (selectedTemplateInfo.value && selectedTemplateInfo.value.type !== 2) {
    await loadTableData(data);
  }
};

// 处理表格页面内的搜索（历史库专用）
const handleTableSearch = async (tab: TabItem) => {
  // 验证是否为历史库（时序数据库）
  if (!selectedTemplateInfo.value || selectedTemplateInfo.value.type !== 2) {
    return;
  }

  // 验证时间范围
  if (!dateRange.value || !startTime.value || !endTime.value) {
    showNotification("请选择时间范围", { type: "warning" });
    return;
  }

  // 根据 tab.id 找到对应的节点
  const node = findNodeById(treeData.value, tab.id);
  if (!node) {
    showNotification("未找到对应的表节点", { type: "warning" });
    return;
  }

  // 加载表格数据
  await loadTableData(node);
};

// 复制key值
const handleCopyKey = (tab: TabItem) => {
  if (!tab.stringKey) {
    showNotification("没有可复制的内容", { type: "warning" });
    return;
  }
  navigator.clipboard
    .writeText(tab.stringKey)
    .then(() => {
      showNotification("已复制到剪贴板", { type: "success" });
    })
    .catch(() => {
      showNotification("复制失败", { type: "warning" });
    });
};

// 复制value值
const handleCopyValue = (tab: TabItem) => {
  if (!tab.stringValue) {
    showNotification("没有可复制的内容", { type: "warning" });
    return;
  }
  navigator.clipboard
    .writeText(tab.stringValue)
    .then(() => {
      showNotification("已复制到剪贴板", { type: "success" });
    })
    .catch(() => {
      showNotification("复制失败", { type: "warning" });
    });
};

// 刷新Redis数据（重新加载当前节点数据）
const handleRefreshRedisData = async () => {
  if (!currentRedisData.value || !selectedNode.value) {
    return;
  }

  // 重置防双击逻辑，允许立即刷新
  lastClickTime = 0;
  lastClickNodeId = null;

  // 重新调用 handleNodeClick，效果和点击左边树节点一样
  await handleNodeClick(selectedNode.value);
};

// 将数字类型转换为字符串类型名称
function getFieldTypeName(typeNumber: number): string {
  const typeMap: Record<number, string> = {
    0: "UNKNOWN",
    1: "BOOL",
    2: "BYTE",
    3: "OCTET",
    4: "SHORT",
    5: "USHORT",
    6: "LONG",
    7: "ULONG",
    8: "LONGLONG",
    9: "ULONGLONG",
    10: "FLOAT",
    11: "DOUBLE",
    12: "STRING",
    13: "TIMESTAMP",
    14: "TIME",
    15: "RTIME",
    16: "STIME",
    17: "RSTIME",
    18: "DATE",
    19: "JSON",
  };
  return typeMap[typeNumber] || "无";
}

// 处理新建查询
const handleNewQuery = () => {
  queryCounter.value++;
  const newTabId = `query-${Date.now()}-${queryCounter.value}`;
  const newTabName = `无标题新建查询页面 ${queryCounter.value}`;

  activeTabs.value.push({
    id: newTabId,
    name: newTabName,
    type: "model", // 默认类型，不影响查询功能
    tabType: "query",
    queryContent: "", // 初始化空的SQL内容
    queryActiveTab: "data", // 默认显示数据tab
  });
  activeTabId.value = newTabId;
};

// 处理查询内容变化
const handleQueryContentChange = (tab: TabItem, value: string) => {
  // 直接更新tab的queryContent，因为tab是从activeTabs.value中引用的，应该是响应式的
  if (tab) {
    tab.queryContent = value;
  }
};

// 处理运行查询
const handleRunQuery = async (tab: TabItem) => {
  if (!tab.queryContent || !tab.queryContent.trim()) {
    showNotification("请输入SQL查询语句", { type: "warning" });
    return;
  }

  // 清空之前的结果
  tab.queryError = undefined;
  tab.queryResults = undefined;
  tab.queryColumns = undefined;
  tab.queryInfo = undefined;

  // 记录开始时间
  const startTime = Date.now();

  try {
    // TODO: 调用实际的SQL执行API
    // const res = await QueryAPI.executeSql({ sql: tab.queryContent });

    // 模拟查询执行（后续需要替换为真实API调用）
    const sql = tab.queryContent.trim().toUpperCase();

    // 模拟错误情况
    if (sql.includes("ERROR") || sql.includes("不存在")) {
      const executionTime = Date.now() - startTime;
      tab.queryError = "错误: 关系不存在或查询语法错误";
      tab.queryInfo = {
        executionTime,
        executedAt: new Date().toLocaleString(),
        rowCount: 0,
        columnCount: 0,
      };
      showNotification("查询执行失败", { type: "error" });
      return;
    }

    // 模拟成功情况 - 生成示例数据
    const mockData = Array.from({ length: 100 }, (_, i) => {
      const row: Record<string, any> = { id: i + 1 };
      // 根据SELECT语句生成列（简化处理）
      if (sql.includes("SELECT *")) {
        row["column1"] = `value${i + 1}_1`;
        row["column2"] = `value${i + 1}_2`;
        row["column3"] = `value${i + 1}_3`;
      }
      return row;
    });

    // 计算执行时间
    const executionTime = Date.now() - startTime;

    // 根据数据生成列定义
    if (mockData.length > 0) {
      const columns: QueryColumn[] = Object.keys(mockData[0]).map((key) => ({
        prop: key,
        name: key,
      }));
      tab.queryColumns = columns;
      tab.queryResults = mockData;

      // 保存查询信息
      tab.queryInfo = {
        executionTime,
        executedAt: new Date().toLocaleString(),
        rowCount: mockData.length,
        columnCount: columns.length,
      };
    }

    showNotification("查询执行成功", { type: "success" });
  } catch (error: any) {
    const executionTime = Date.now() - startTime;
    tab.queryError = error.message || "查询执行失败";
    tab.queryInfo = {
      executionTime,
      executedAt: new Date().toLocaleString(),
      rowCount: 0,
      columnCount: 0,
    };
    showNotification("查询执行失败");
  }
};

// 处理tab移除
const handleTabRemove = (tabId: string) => {
  const index = activeTabs.value.findIndex((tab) => tab.id === tabId);
  if (index > -1) {
    activeTabs.value.splice(index, 1);
    delete openTableDataMap.value[tabId];
    delete openTablePagination.value[tabId];
    delete openTableSelection.value[tabId];
    delete openTableSelectedRows.value[tabId];
    delete isSelecting.value[tabId];
    delete currentEditingCell.value[tabId];
    // 清理编辑相关的原始值
    Object.keys(editingOriginalValue.value).forEach((key) => {
      if (key.startsWith(`${tabId}-`)) {
        delete editingOriginalValue.value[key];
      }
    });

    // 清理查询编辑状态
    delete queryEditingCell.value[tabId];
    delete querySelectedRows.value[tabId];
    Object.keys(queryEditingOriginalValue.value).forEach((key) => {
      if (key.startsWith(`${tabId}-`)) {
        delete queryEditingOriginalValue.value[key];
      }
    });

    if (activeTabId.value === tabId) {
      activeTabId.value = activeTabs.value.length > 0 ? activeTabs.value[0].id : "";
    }
  }
};

// 处理tab点击
const handleTabClick = (tab: any) => {
  activeTabId.value = tab.paneName;

  // 根据tab找到对应的树节点并设置为选中状态
  const currentTab = activeTabs.value.find((t) => t.id === tab.paneName);
  if (currentTab) {
    // 根据nodeId找到对应的树节点
    const findNodeById = (nodes: TreeNode[], nodeId: string): TreeNode | null => {
      for (const node of nodes) {
        if (node.id === nodeId) {
          return node;
        }
        if (node.children) {
          const found = findNodeById(node.children, nodeId);
          if (found) return found;
        }
      }
      return null;
    };

    const targetNode = findNodeById(treeData.value, currentTab.id);
    if (targetNode) {
      selectedNode.value = targetNode;
    }
  }
};

// ===== 表节点内联操作（重命名 / 删除） =====
const getDisplayName = (node: TreeNode) => {
  // keyInfo 节点优先使用 keyName
  if (node?.type === "keyInfo" && node?.keyName) {
    return node.keyName;
  }
  const name = (node?.name || "").trim();
  //有描述的加上括号展示设备描述，没有就只展示名字
  if (node.description) {
    return `${name} (${node.description})`;
  }
  return name;
};

// 新增目录节点
const handleAddDirNode = (parentNode: TreeNode) => {
  isEditMode.value = false;
  editingNode.value = parentNode;
  editTableForm.id = "";
  editTableForm.name = "";
  editTableForm.alias = "";
  editTableForm.description = "";
  editTableForm.nodeType = "table"; // 默认选择目录
  editTableForm.tagNames = [""];
  editTableDialogVisible.value = true;
};

const editTableDialogVisible = ref(false);
const isEditMode = ref(false);
const editingNode = ref<TreeNode | null>(null);
const editTableForm = reactive<{
  id: string;
  name: string;
  alias: string;
  description: string;
  nodeType: string; // 新增：节点类型选择
  tagNames: string[];
}>({
  id: "",
  name: "",
  alias: "",
  description: "",
  nodeType: "table", // 默认选择表
  tagNames: [""],
});
const editTableFormRef = ref();

const addTag = () => {
  if (!Array.isArray(editTableForm.tagNames)) editTableForm.tagNames = [] as any;
  editTableForm.tagNames.push("");
};

const removeTag = (index: number) => {
  if (index >= 0 && index < editTableForm.tagNames.length) {
    editTableForm.tagNames.splice(index, 1);
    if (editTableForm.tagNames.length === 0) {
      editTableForm.tagNames.push("");
    }
  }
};

// 通用表单校验规则：名称必填且英文（字母开头，字母数字下划线）
const tableFormRules = reactive({
  name: [
    { required: true, message: "请输入英文名称", trigger: "blur" },
    {
      pattern: /^[a-zA-Z][a-zA-Z0-9_]*$/,
      message: "仅限英文字母开头，包含字母数字下划线",
      trigger: ["blur", "change"],
    },
  ],
});

const handleRenameTableNode = (node: TreeNode) => {
  if (!node || node.type !== "table") return;
  console.log(node);
  isEditMode.value = true;
  editingNode.value = node;
  editTableForm.id = node.id;
  editTableForm.name = node.name || "";
  editTableForm.alias = node.alias || "";
  editTableForm.description = node.description || "";
  // 回填标签，若无则提供一个空输入位
  editTableForm.tagNames =
    (node as any).tagNames && (node as any).tagNames.length > 0 ? (node as any).tagNames : [""];
  editTableDialogVisible.value = true;
};
//确认新增表
const confirmEditTable = async () => {
  if (!editTableFormRef.value || !editingNode.value) return;

  const isValid = await editTableFormRef.value.validate();
  if (!isValid) return;

  // 仅在点击确定时校验 TAG（英文与下划线）
  const normalizedTags = (editTableForm.tagNames || [])
    .map((t) => (t || "").trim())
    .filter((t) => t.length > 0);
  const tagPattern = /^[A-Za-z_]+$/;
  for (const t of normalizedTags) {
    if (!tagPattern.test(t)) {
      showNotification("TAG 仅支持英文与下划线", { type: "error" });
      return;
    }
  }

  try {
    const formData = {
      name: editTableForm.name.trim(),
      alias: editTableForm.alias.trim(),
      description: editTableForm.description.trim(),
      tagNames: normalizedTags,
    };

    if (isEditMode.value) {
      await handleEditTable(formData);
    } else {
      await handleAddTable(formData);
    }
  } catch (error) {
    console.error("操作失败:", error);
    showNotification("操作失败，请重试", { type: "error" });
  }
};

// 编辑表节点
const handleEditTable = async (formData: {
  name: string;
  alias: string;
  description: string;
  tagNames: string[];
}) => {
  const node = editingNode.value!;

  // 更新节点数据
  Object.assign(node, formData);

  // 更新对应的tab名称
  const tab = activeTabs.value.find((t) => t.id === node.id);
  if (tab) {
    tab.name = node.name;
  }

  // 更新
  const res = await TemplateAPI.updateTableInfoById({
    tableId: node.id,
    name: formData.name,
    alias: formData.alias,
    description: formData.description,
    tagNames: formData.tagNames,
  });

  if (res) {
    showNotification("已更新数据库层级信息", { type: "success" });
    editTableDialogVisible.value = false;
  }
};

// 新增表节点
const handleAddTable = async (formData: {
  name: string;
  alias: string;
  description: string;
  tagNames: string[];
}) => {
  if (editTableForm.nodeType !== "table") return;

  const res = await TemplateAPI.addTableByTemplateId({
    templateId: queryParams.ids[0],
    table: formData,
  });

  if (res) {
    const parent = editingNode.value!;
    const idPrefix = currentType.value === "1" ? "model" : "history";
    const newNode: TreeNode = {
      id: `${idPrefix}-${res.id}`,
      name: formData.name,
      alias: formData.alias,
      type: "table",
      description: formData.description,
      tagNames: formData.tagNames,
    };

    parent.children = parent.children || [];
    parent.children.push(newNode);
    editTableDialogVisible.value = false;
  }
};

// 递归查找父节点与索引
const findNodeParentAndIndex = (
  nodes: TreeNode[],
  nodeId: string,
  parent: TreeNode | null = null
): { parent: TreeNode | null; index: number } | null => {
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (node.id === nodeId) return { parent, index: i };
    if (node.children) {
      const res = findNodeParentAndIndex(node.children, nodeId, node);
      if (res) return res;
    }
  }
  return null;
};

const handleDeleteTableNode = async (node: TreeNode) => {
  if (!node || node.type !== "table") return;
  try {
    await ElMessageBox.confirm(`确定删除表"${node.name}"吗？`, "删除确认", {
      confirmButtonText: "删除",
      cancelButtonText: "取消",
      type: "warning",
    });
    const res = findNodeParentAndIndex(treeData.value, node.id);
    if (res) {
      //先删除库里面的结构
      const result = await TemplateAPI.deleteTemplate({ ids: [node.id] });
      if (result) {
        //再从前端的树上删除
        const { parent, index } = res;
        if (parent && parent.children) parent.children.splice(index, 1);
        else treeData.value.splice(index, 1);
        // 关闭对应tab
        const idx = activeTabs.value.findIndex((t) => t.id === node.id);
        if (idx > -1) {
          const removed = activeTabs.value.splice(idx, 1)[0];
          if (activeTabId.value === removed.id) activeTabId.value = activeTabs.value[0]?.id || "";
        }
        if (selectedNode.value?.id === node.id) selectedNode.value = null;
        showNotification("删除成功", { type: "success" });
      }
    }
  } catch {
    // ignore
  }
};

// 获取打开表数据（Excel风格）
const getTableOpenData = (tabId: string) => {
  return openTableDataMap.value[tabId] || [];
};

// 计算表格最大高度（统一计算，根据屏幕自适应）
const calculateTableHeight = () => {
  // 查找当前激活的 tab 容器
  const tabContainer = document.querySelector(".tab-container");
  if (!tabContainer) {
    // 元素不存在时（如初始化时还没有 tab），使用默认值
    return;
  }
  const maxHeight = tabContainer.getBoundingClientRect().height - 160;
  tableMaxHeight.value = Math.max(maxHeight, 500);
};

// 获取表格最大高度
// const getTableMaxHeight = (): number => {
//   return tableMaxHeight.value;
// };

// 设置表头引用
const setHeaderRef = (el: HTMLElement | null, tabId: string) => {
  if (el) {
    headerRefs.value[tabId] = el;
  } else {
    delete headerRefs.value[tabId];
  }
};

// 设置表体引用
const setBodyRef = (el: HTMLElement | null, tabId: string) => {
  if (el) {
    bodyRefs.value[tabId] = el;
    // 初始化时同步列宽
    nextTick(() => {
      syncCustomTableWidth(tabId);
    });
  } else {
    delete bodyRefs.value[tabId];
  }
};

// 处理自定义表格滚动，同步表头和表体
const handleCustomTableScroll = (event: Event, tabId: string) => {
  const bodyWrapper = event.target as HTMLElement;
  const scrollLeft = bodyWrapper.scrollLeft;

  // 同步表头的水平滚动
  const headerWrapper = headerRefs.value[tabId];
  if (headerWrapper) {
    headerWrapper.scrollLeft = scrollLeft;
  }
};

// 确保表头和表体宽度一致，并且每列宽度对齐（原生表格）
const syncCustomTableWidth = (tabId: string) => {
  nextTick(() => {
    const headerWrapper = headerRefs.value[tabId];
    const bodyWrapper = bodyRefs.value[tabId];

    if (headerWrapper && bodyWrapper) {
      const headerTable = headerWrapper.querySelector("table") as HTMLElement;
      const bodyTable = bodyWrapper.querySelector("table") as HTMLElement;

      if (headerTable && bodyTable) {
        // 获取表头和表体的所有列
        const headerCells = headerTable.querySelectorAll("th");
        const bodyCells = bodyTable.querySelectorAll("tbody tr:first-child td");

        // 确保列数一致
        if (headerCells.length === bodyCells.length && headerCells.length > 0) {
          // 先计算每列的最大宽度
          const columnWidths: number[] = [];

          headerCells.forEach((headerCell, index) => {
            const bodyCell = bodyCells[index] as HTMLElement;
            if (bodyCell) {
              // 获取实际渲染宽度
              const headerWidth = headerCell.getBoundingClientRect().width;
              const bodyWidth = bodyCell.getBoundingClientRect().width;
              // 使用较大的宽度，确保内容完整显示
              const maxWidth = Math.max(headerWidth, bodyWidth, 100); // 最小宽度100px
              columnWidths.push(maxWidth);
            }
          });

          // 应用计算出的宽度到所有列
          headerCells.forEach((headerCell, index) => {
            const bodyCell = bodyCells[index] as HTMLElement;
            if (bodyCell && columnWidths[index]) {
              const width = columnWidths[index];
              (headerCell as HTMLElement).style.width = `${width}px`;
              (headerCell as HTMLElement).style.minWidth = `${width}px`;
              (headerCell as HTMLElement).style.maxWidth = `${width}px`;
              bodyCell.style.width = `${width}px`;
              bodyCell.style.minWidth = `${width}px`;
              bodyCell.style.maxWidth = `${width}px`;
            }
          });

          // 确保表格总宽度一致
          const totalWidth = columnWidths.reduce((sum, width) => sum + width, 0);
          if (totalWidth > 0) {
            headerTable.style.width = `${totalWidth}px`;
            bodyTable.style.width = `${totalWidth}px`;
          }
        }
      }
    }
  });
};
// 监听窗口大小变化，重新计算表格高度
const handleResize = () => {
  calculateTableHeight();
};

// 获取表格列配置
const getExcelColumns = (tabId: string) => {
  const tab = activeTabs.value.find((t) => t.id === tabId);
  if (!tab) return [];

  // 从表节点中获取字段信息作为列
  // const node = findNodeById(treeData.value, tab.id);
  console.log(tabId, openTableHeaderMap.value[tabId], "表的字段信息节点");
  if (!openTableHeaderMap.value[tabId]) return [];

  return openTableHeaderMap.value[tabId].map((field: TableField) => {
    // 类型显示：如果有长度则显示长度
    // 如果 dataType 不存在，就不展示类型
    const typeDisplay =
      field.dataType !== undefined
        ? field.length
          ? `${getFieldTypeName(field.dataType)}(${field.length})`
          : getFieldTypeName(field.dataType)
        : "";
    return {
      prop: field.name,
      name: field.name, // 字段名（第一行显示）
      type: typeDisplay, // 类型（第二行显示）
      description: field.description, // 字段描述（用于 tooltip）
      isKey: field.isKey,
      isNullable: field.isNullable,
      isTag: field.isTag,
    };
  });
};

// 递归查找节点
const findNodeById = (nodes: TreeNode[], nodeId: string): TreeNode | null => {
  for (const node of nodes) {
    if (node.id === nodeId) return node;
    if (node.children) {
      const found = findNodeById(node.children, nodeId);
      if (found) return found;
    }
  }
  return null;
};

// 获取单元格在表格中的位置（行和列索引）
const getCellPosition = (event: MouseEvent): { row: number; col: number } | null => {
  const target = event.target as HTMLElement;
  const cellContent = target.closest(".cell-content");
  if (!cellContent) return null;

  // 从data属性获取行和列索引
  const rowIndex = parseInt(cellContent.getAttribute("data-row-index") || "-1");
  const colIndex = parseInt(cellContent.getAttribute("data-col-index") || "-1");

  if (rowIndex === -1 || colIndex === -1) return null;

  return { row: rowIndex, col: colIndex };
};

// 处理表格鼠标按下
const handleTableMouseDown = (event: MouseEvent, tabId: string) => {
  const pos = getCellPosition(event);
  if (!pos) return;

  isSelecting.value[tabId] = true;
  openTableSelection.value[tabId] = {
    startRow: pos.row,
    startCol: pos.col,
    endRow: pos.row,
    endCol: pos.col,
  };
};

// 处理表格鼠标移动
const handleTableMouseMove = (event: MouseEvent, tabId: string) => {
  if (!isSelecting.value[tabId]) return;

  const pos = getCellPosition(event);
  if (!pos || !openTableSelection.value[tabId]) return;

  openTableSelection.value[tabId].endRow = pos.row;
  openTableSelection.value[tabId].endCol = pos.col;
};

// 处理表格鼠标释放
const handleTableMouseUp = (event: MouseEvent, tabId: string) => {
  if (!isSelecting.value[tabId]) return;
  isSelecting.value[tabId] = false;

  // 更新选中的行索引
  const selection = openTableSelection.value[tabId];
  if (!selection) return;

  const { startRow, endRow } = selection;
  const minRow = Math.min(startRow, endRow);
  const maxRow = Math.max(startRow, endRow);

  // 获取所有选中的行索引
  const selectedRows: number[] = [];
  for (let i = minRow; i <= maxRow; i++) {
    selectedRows.push(i);
  }

  openTableSelectedRows.value[tabId] = selectedRows;
};

// 处理表格鼠标离开
const handleTableMouseLeave = (tabId: string) => {
  isSelecting.value[tabId] = false;
};

// 判断单元格是否被选中
const isCellSelected = (tabId: string, rowIndex: number, colIndex: number): boolean => {
  const selection = openTableSelection.value[tabId];
  if (!selection) return false;

  const { startRow, startCol, endRow, endCol } = selection;
  const minRow = Math.min(startRow, endRow);
  const maxRow = Math.max(startRow, endRow);
  const minCol = Math.min(startCol, endCol);
  const maxCol = Math.max(startCol, endCol);

  return rowIndex >= minRow && rowIndex <= maxRow && colIndex >= minCol && colIndex <= maxCol;
};

// 判断行是否被选中
const isRowSelected = (tabId: string, rowIndex: number): boolean => {
  const selectedRows = openTableSelectedRows.value[tabId] || [];
  return selectedRows.includes(rowIndex);
};

// 判断单元格是否在编辑状态
// const isEditingCell = (tabId: string, rowIndex: number, colKey: string): boolean => {
//   const editing = currentEditingCell.value[tabId];
//   return editing?.rowIndex === rowIndex && editing?.colKey === colKey;
// };

// 处理单元格输入框聚焦
const handleCellInputFocus = (event: FocusEvent) => {
  const target = event.target as HTMLInputElement;
  if (target) {
    target.select();
  }
};

// 处理单元格单击编辑（打开表）
const handleCellClick = async (scope: any, tabId: string, colKey: string) => {
  // 保存原始值
  const key = `${tabId}-${scope.$index}-${colKey}`;
  editingOriginalValue.value[key] = scope.row[colKey];

  // 进入编辑模式
  currentEditingCell.value[tabId] = {
    rowIndex: scope.$index,
    colKey,
  };

  // 等待DOM更新后聚焦输入框
  await nextTick();
  const cellContent = document.querySelector(
    `[data-row-index="${scope.$index}"][data-col-index] .cell-input`
  ) as HTMLElement;
  if (cellContent) {
    const input = cellContent.querySelector("input") as HTMLInputElement;
    if (input) {
      input.focus();
      input.select(); // 选中所有文本
    }
  }
};

// 处理单元格编辑完成（失去焦点或按回车）
// const handleCellEditBlur = (scope: any, tabId: string, colKey: string) => {
//   // 更新数据
//   const data = openTableDataMap.value[tabId];
//   if (data && data[scope.$index]) {
//     data[scope.$index][colKey] = scope.row[colKey];
//     // 触发响应式更新
//     openTableDataMap.value[tabId] = [...data];
//   }
//
//   // 清除原始值
//   const key = `${tabId}-${scope.$index}-${colKey}`;
//   delete editingOriginalValue.value[key];
//
//   // 退出编辑模式
//   currentEditingCell.value[tabId] = null;
// };

// 处理单元格编辑取消（按ESC）
// const handleCellEditCancel = (tabId: string) => {
//   const editing = currentEditingCell.value[tabId];
//   if (!editing) return;
//
//   // 恢复原始值
//   const key = `${tabId}-${editing.rowIndex}-${editing.colKey}`;
//   const originalValue = editingOriginalValue.value[key];
//
//   if (originalValue !== undefined) {
//     const data = openTableDataMap.value[tabId];
//     if (data && data[editing.rowIndex]) {
//       data[editing.rowIndex][editing.colKey] = originalValue;
//       // 触发响应式更新
//       openTableDataMap.value[tabId] = [...data];
//     }
//     delete editingOriginalValue.value[key];
//   }
//
//   // 退出编辑模式
//   currentEditingCell.value[tabId] = null;
// };

// 判断查询结果单元格是否在编辑状态
const isEditingQueryCell = (tabId: string, rowIndex: number, colKey: string): boolean => {
  const editing = queryEditingCell.value[tabId];
  return editing?.rowIndex === rowIndex && editing?.colKey === colKey;
};

// 处理查询结果单元格双击编辑
const handleQueryCellDoubleClick = async (scope: any, tabId: string, colKey: string) => {
  // 保存原始值
  const key = `${tabId}-${scope.$index}-${colKey}`;
  queryEditingOriginalValue.value[key] = scope.row[colKey];

  // 进入编辑模式
  queryEditingCell.value[tabId] = {
    rowIndex: scope.$index,
    colKey,
  };

  // 等待DOM更新后聚焦输入框
  await nextTick();
  const cellContent = document.querySelector(
    `[data-row-index="${scope.$index}"][data-col-index] .cell-input`
  ) as HTMLElement;
  if (cellContent) {
    const input = cellContent.querySelector("input") as HTMLInputElement;
    if (input) {
      input.focus();
      input.select();
    }
  }
};

// 处理查询结果单元格编辑完成（失去焦点或按回车）
const handleQueryCellEditBlur = (scope: any, tabId: string, colKey: string) => {
  // 更新数据 - 直接更新tab的queryResults
  const tab = activeTabs.value.find((t) => t.id === tabId);
  if (tab && tab.queryResults && tab.queryResults[scope.$index]) {
    tab.queryResults[scope.$index][colKey] = scope.row[colKey];
    // 触发响应式更新
    tab.queryResults = [...tab.queryResults];
  }

  // 清除原始值
  const key = `${tabId}-${scope.$index}-${colKey}`;
  delete queryEditingOriginalValue.value[key];

  // 退出编辑模式
  queryEditingCell.value[tabId] = null;
};

// 处理查询结果单元格编辑取消（按ESC）
const handleQueryCellEditCancel = (tabId: string) => {
  const editing = queryEditingCell.value[tabId];
  if (!editing) return;

  // 恢复原始值
  const key = `${tabId}-${editing.rowIndex}-${editing.colKey}`;
  const originalValue = queryEditingOriginalValue.value[key];

  if (originalValue !== undefined) {
    const tab = activeTabs.value.find((t) => t.id === tabId);
    if (tab && tab.queryResults && tab.queryResults[editing.rowIndex]) {
      tab.queryResults[editing.rowIndex][editing.colKey] = originalValue;
      // 触发响应式更新
      tab.queryResults = [...tab.queryResults];
    }
    delete queryEditingOriginalValue.value[key];
  }

  // 退出编辑模式
  queryEditingCell.value[tabId] = null;
};

// 处理查询结果表格选择变化
const handleQuerySelectionChange = (tabId: string, selection: any[]) => {
  querySelectedRows.value[tabId] = selection;
};

// 处理表格行双击事件
const handleRowDoubleClick = (row: any, tabId: string, tableType: "open" | "query") => {
  // 获取列信息以便更好地展示
  let columns: any[] = [];

  if (tableType === "open") {
    // 打开表的列信息
    columns = getExcelColumns(tabId);
  } else if (tableType === "query") {
    // 查询结果表的列信息
    const tab = activeTabs.value.find((t) => t.id === tabId);
    if (tab && tab.queryColumns) {
      columns = tab.queryColumns;
    }
  }

  // 构建展示数据，使用列名作为标签
  const displayData: Record<string, any> = {};
  const primaryKeys = new Set<string>(); // 存储主键字段名

  if (columns.length > 0) {
    // 如果有列信息，使用列名作为标签，列属性作为键获取值
    columns.forEach((col) => {
      const propKey = col.prop || col.name;
      const label = col.name || propKey;
      const value = row[propKey];
      displayData[label] = value !== null && value !== undefined ? value : "-";
      // 如果是主键，记录到主键集合中
      if (col.isKey) {
        primaryKeys.add(label);
      }
    });
  } else {
    // 如果列信息为空，直接使用原始数据的键值对
    Object.keys(row).forEach((key) => {
      const value = row[key];
      displayData[key] = value !== null && value !== undefined ? value : "-";
    });
  }

  currentRowData.value = displayData;
  currentRowPrimaryKeys.value = primaryKeys;
  rowInfoDialogVisible.value = true;
};

// 处理表头双击事件
const handleHeaderDoubleClick = (column: any, tabId: string, tableType: "open" | "query") => {
  const headerData: Record<string, any> = {
    name: column.name || "-",
    prop: column.prop || column.name || "-",
    type: column.type || "-",
    description: column.description || "-",
  };

  // 对于打开表，尝试从 openTableHeaderMap 获取更详细的字段信息
  if (tableType === "open") {
    const fields = openTableHeaderMap.value[tabId];
    if (fields && Array.isArray(fields)) {
      const field = fields.find(
        (f: TableField) => f.name === column.prop || f.name === column.name
      );
      if (field) {
        // 合并详细字段信息
        headerData.name = field.name || headerData.name;
        headerData.prop = field.name || headerData.prop;
        headerData.description = field.description || headerData.description;
        headerData.isKey = field.isKey || false;
        headerData.isNullable = field.isNullable !== undefined ? field.isNullable : true;
        headerData.isTag = field.isTag || false;
        headerData.length = field.length || undefined;
        headerData.dataType =
          field.dataType !== undefined ? getFieldTypeName(field.dataType) : undefined;
        // 如果类型为空，使用 dataType
        if (!headerData.type && headerData.dataType) {
          headerData.type = field.length
            ? `${headerData.dataType}(${field.length})`
            : headerData.dataType;
        }
      } else {
        // 如果没有找到详细字段信息，使用列信息中的属性
        headerData.isKey = column.isKey || false;
        headerData.isNullable = column.isNullable !== undefined ? column.isNullable : true;
        headerData.isTag = column.isTag || false;
      }
    } else {
      // 如果没有字段信息，使用列信息中的属性
      headerData.isKey = column.isKey || false;
      headerData.isNullable = column.isNullable !== undefined ? column.isNullable : true;
      headerData.isTag = column.isTag || false;
    }
  } else {
    // 查询结果表的信息较少，只使用列信息
    headerData.isKey = column.isKey || false;
    headerData.isNullable = column.isNullable !== undefined ? column.isNullable : true;
    headerData.isTag = column.isTag || false;
  }

  currentHeaderData.value = headerData;
  headerInfoDialogVisible.value = true;
};

// 判断是否可以删除查询结果行
const canDeleteQueryRow = (tab: TabItem) => {
  const selectedRows = querySelectedRows.value[tab.id] || [];
  return selectedRows.length > 0;
};

// 保存查询结果
const handleSaveQueryResults = async (tab: TabItem) => {
  if (!tab.queryResults) {
    showNotification("没有可保存的数据", { type: "warning" });
    return;
  }
  showNotification("数据保存成功", { type: "success" });
};

// 添加查询结果行
const handleAddQueryRow = (tab: TabItem) => {
  if (!tab.queryResults || !tab.queryColumns) {
    showNotification("请先执行查询", { type: "warning" });
    return;
  }

  // 创建空行数据
  const emptyRow: Record<string, any> = {};
  tab.queryColumns.forEach((col) => {
    emptyRow[col.prop] = "";
  });

  // 添加到数据
  tab.queryResults.push(emptyRow);
  // 触发响应式更新
  tab.queryResults = [...tab.queryResults];
};

// 删除查询结果行
const handleDeleteQueryRow = (tab: TabItem) => {
  const selectedRows = querySelectedRows.value[tab.id] || [];
  if (selectedRows.length === 0) {
    showNotification("请先选择要删除的行", { type: "warning" });
    return;
  }

  if (!tab.queryResults) {
    return;
  }

  // 获取选中行的索引
  const selectedIndices = selectedRows
    .map((row) => tab.queryResults!.indexOf(row))
    .filter((idx) => idx !== -1);

  if (selectedIndices.length === 0) {
    showNotification("未找到选中的行", { type: "warning" });
    return;
  }

  // 按索引从大到小排序，避免删除时索引变化
  const sortedIndices = [...selectedIndices].sort((a, b) => b - a);
  sortedIndices.forEach((index) => {
    tab.queryResults!.splice(index, 1);
  });

  // 触发响应式更新
  tab.queryResults = [...tab.queryResults];
  // 清空选中
  querySelectedRows.value[tab.id] = [];

  showNotification(`已删除 ${selectedIndices.length} 行`, { type: "success" });
};

// 处理表格选择变化
// 获取表名显示（别名不存在时不显示括号）
const getTableDisplayName = (tab: { name?: string; alias?: string }) => {
  if (!tab.alias || tab.alias.trim() === "") {
    return tab.name || "";
  }
  return `${tab.name}(${tab.alias})`;
};

// 打开表的计算属性
const currentOpenTableSelectedRows = computed(() => {
  const key = activeTabId.value;
  return key ? openTableSelectedRows.value[key] || [] : [];
});

const canInsertRow = computed(() => {
  const currentTab = activeTabs.value.find((tab) => tab.id === activeTabId.value);
  if (!currentTab || currentTab.tabType !== "open") return false;
  return currentOpenTableSelectedRows.value.length === 1;
});

const canDeleteRow = computed(() => {
  const currentTab = activeTabs.value.find((tab) => tab.id === activeTabId.value);
  if (!currentTab || currentTab.tabType !== "open") return false;
  return currentOpenTableSelectedRows.value.length > 0;
});

// 打开表的操作函数
const handleSaveOpenTable = async (tab: TabItem) => {
  const data = openTableDataMap.value[tab.id] || [];
  showNotification("数据保存成功", { type: "success" });
  console.log("保存的数据:", data);
  // 这里可以调用 API 保存数据
};

const handleAddRow = (tab: TabItem) => {
  const columns = getExcelColumns(tab.id);
  if (columns.length === 0) return;

  // 创建空行数据
  const emptyRow: Record<string, string> = {};
  columns.forEach((col) => {
    emptyRow[col.prop] = "";
  });

  // 添加到数据
  if (!openTableDataMap.value[tab.id]) {
    openTableDataMap.value[tab.id] = [];
  }
  openTableDataMap.value[tab.id].push(emptyRow);
  // 触发响应式更新
  openTableDataMap.value[tab.id] = [...openTableDataMap.value[tab.id]];

  showNotification("已添加 1 行", { type: "success" });
};

const handleInsertRow = (tab: TabItem) => {
  const selectedRows = openTableSelectedRows.value[tab.id] || [];
  if (selectedRows.length !== 1) {
    showNotification("请先选择一行进行插入", { type: "warning" });
    return;
  }

  const columns = getExcelColumns(tab.id);
  if (columns.length === 0) return;

  const selectedIndex = selectedRows[0];
  const data = openTableDataMap.value[tab.id] || [];

  // 创建空行数据
  const emptyRow: Record<string, string> = {};
  columns.forEach((col) => {
    emptyRow[col.prop] = "";
  });

  // 插入到选中位置
  data.splice(selectedIndex, 0, emptyRow);
  openTableDataMap.value[tab.id] = [...data];

  // 更新选中行索引
  openTableSelectedRows.value[tab.id] = [selectedIndex];

  showNotification("行插入成功", { type: "success" });
};

const handleDeleteRow = (tab: TabItem) => {
  const selectedRows = openTableSelectedRows.value[tab.id] || [];
  if (selectedRows.length === 0) {
    showNotification("请先选择要删除的行", { type: "warning" });
    return;
  }

  const data = openTableDataMap.value[tab.id] || [];
  const deletedCount = selectedRows.length;

  // 按索引从大到小排序，避免删除时索引变化
  const sortedRows = [...selectedRows].sort((a, b) => b - a);
  sortedRows.forEach((index) => {
    data.splice(index, 1);
  });

  openTableDataMap.value[tab.id] = [...data];
  openTableSelectedRows.value[tab.id] = [];

  showNotification(`已删除 ${deletedCount} 行`, { type: "success" });
};

const currentType = ref("");

const queryParams = reactive({
  ids: [] as string[],
  page: 1,
  type: 0,
  pageSize: 1000,
  returnTotal: true,
});
onUnmounted(() => {
  // 清理窗口大小变化监听
  window.removeEventListener("resize", handleResize);
});

onUnmounted(() => {
  // 清理窗口大小变化监听
  window.removeEventListener("resize", handleResize);
});

// 监听 tab 切换，重新计算高度
watch(
  () => activeTabId.value,
  () => {
    calculateTableHeight();
  }
);

// 监听搜索关键词变化，过滤树节点
watch(
  () => treeSearchKeyword.value,
  (val) => {
    if (treeRef.value) {
      treeRef.value.filter(val);
    }
  }
);

onMounted(async () => {
  // 监听窗口大小变化
  window.addEventListener("resize", handleResize);

  await loadTenantOptions();
  // 初始计算表格高度（使用 nextTick 确保 DOM 已渲染）
  nextTick(() => {
    calculateTableHeight();
  });
});
</script>

<style scoped lang="scss">
// 覆盖 el-card 的 body 样式
// 使用更具体的选择器来提高优先级，确保能覆盖 Element Plus 的默认样式
.data-search {
  height: 100%;
  :deep(.el-card) {
    .el-card__body {
      height: 100%;
      padding: 13px;
    }
  }
}
// 搜索条件区域样式
.search-wrapper {
  display: flex;
  gap: 12px;
  align-items: center;
  height: 40px;
  // margin-bottom: 13px;
  background-color: var(--el-bg-color);

  .filter-item {
    display: flex;
    gap: 8px;
    align-items: center;

    .filter-label {
      font-size: 14px;
      color: var(--el-text-color-regular);
      white-space: nowrap;
    }
  }

  // 选择器样式
  .filter-select {
    width: 200px;
    max-width: 300px;
  }
}

/* 分割线按钮样式 */
:deep(.gutter-horizontal) {
  position: relative;
  background: var(--sidebar-split-color);
  border-right: 1px solid var(--sidebar-split-color);
  border-left: 1px solid var(--sidebar-split-color);

  &::before {
    position: absolute;
    top: 50%;
    left: 50%;
    z-index: 10;
    width: 32px;
    height: 32px;
    cursor: pointer;
    content: "";
    background: var(--sidebar-background);
    border: 2px solid #fff;
    border-radius: 50%;
    box-shadow: 0 2px 8px rgba(64, 158, 255, 0.3);
    transform: translate(-50%, -50%);
    transition: all 0.3s ease;
  }

  &::after {
    position: absolute;
    top: 50%;
    left: 50%;
    z-index: 11;
    width: 16px;
    height: 16px;
    pointer-events: none;
    content: "";
    background-image: url("@/assets/icons/shensuo.svg");
    background-repeat: no-repeat;
    background-position: center;
    background-size: contain;
    filter: brightness(0) invert(1);
    transform: translate(-50%, -50%);
  }

  &:hover::before {
    background: var(--sidebar-background);
    box-shadow: 0 4px 12px rgba(64, 158, 255, 0.4);
    transform: translate(-50%, -50%) scale(1.1);
  }

  &:active::before {
    transform: translate(-50%, -50%) scale(0.95);
  }
}

// 通用选择器 - 必须在更具体的选择器之前
.table-header {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  margin-bottom: 16px;
  background-color: var(--el-fill-color-lighter);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
}

.table-name {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  min-width: 120px;
  font-size: 18px;
  font-weight: 600;
  color: var(--el-text-color-primary);

  &::before {
    margin-right: 8px;
    font-size: 16px;
    content: "📊";
  }
}

.table-actions {
  display: flex;
  flex: 0 0 auto;
  flex-wrap: wrap;
  gap: 8px;
}

.table-wrapper {
  flex: 1;
  // 设置最大高度，由外层容器控制滚动
  max-height: 100%;
  overflow-x: auto;
  overflow-y: auto;
}

.cell-text {
  width: 100%;
  min-height: 23px;
  padding: 4px 8px;
  line-height: 1.5;
}

.cell-input {
  width: 100%;

  :deep(.el-input__wrapper) {
    min-height: 23px;
    padding: 4px 8px;
    outline: none;
    border: none;
    border-radius: 0;
    box-shadow: none;
  }

  :deep(.el-input__inner) {
    height: auto;
    padding: 0;
    line-height: 1.5;
  }
}

.table-manage-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  background-color: var(--el-bg-color-page);

  .main-content {
    display: flex;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }

  .sidebar {
    display: flex;
    flex-direction: column;
    background-color: var(--menu-background);

    .tree-search-wrapper {
      flex-shrink: 0;
      padding: 10px 10px 0 0;
      background-color: var(--menu-background);

      .tree-search-input {
        width: 100%;
      }
    }

    .tree-container {
      flex: 1;
      min-height: 0;
      padding: 8px;
      overflow-x: hidden;
      overflow-y: auto;

      .tree-node {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: space-between;
        width: 100%;
        cursor: pointer;
        border: 1px solid transparent;
        border-radius: 4px;
        transition: all 0.2s ease;

        &.active {
          background-color: var(--el-tree-active-color);
          border-color: var(--el-color-primary);
        }

        .node-content {
          display: flex;
          flex: 1;
          align-items: center;

          .node-label {
            font-size: 14px;
          }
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

    .redis-single-view {
      display: flex;
      flex: 1;
      flex-direction: column;
      width: 100%;
      height: 100%;
      overflow: hidden;
    }

    .tab-container {
      display: flex;
      flex: 1;
      flex-direction: column;
      overflow: hidden;

      .custom-tabs {
        display: flex;
        flex-direction: column;
        height: 100%;

        :deep(.el-tabs__header) {
          margin: 0 0 16px 0;
          border-bottom: 1px solid var(--el-border-color-lighter);

          .el-tabs__nav-wrap {
            padding: 0 16px;
          }

          .el-tabs__nav {
            border: none;
          }

          .el-tabs__item {
            padding: 8px 16px;
            margin-right: 4px;
            color: var(--el-text-color-regular);
            background-color: var(--el-fill-color-light);
            border: 1px solid var(--el-border-color);
            border-bottom: none;
            border-radius: 6px 6px 0 0;
            transition: all 0.3s ease;

            &:hover {
              color: var(--el-text-color-primary);
              background-color: var(--el-fill-color);
            }

            &.is-active {
              color: white;
              background-color: var(--el-color-primary);
              border-color: var(--el-color-primary);
            }

            .el-tabs__close {
              visibility: visible;
              margin-left: 8px;
              color: inherit;
              opacity: 1;
              transition: color 0.3s ease;

              &:hover {
                color: var(--el-color-danger);
              }
            }
          }
        }

        :deep(.el-tabs__content) {
          flex: 1;
          padding: 0 0px 13px 13px;
          overflow: hidden;
        }

        :deep(.el-tab-pane) {
          height: 100%;
          overflow: hidden;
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
  }

  .table-editor {
    display: flex;
    flex: 1;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
    background-color: var(--el-bg-color);

    .table-wrapper {
      position: relative;
    }

    :deep(.editable-table) {
      background-color: var(--el-bg-color);
      border-radius: 8px;

      .el-table__header {
        background-color: var(--el-fill-color-lighter);

        th {
          font-weight: 600;
          color: var(--el-text-color-primary);
          // 覆盖通用 th 样式
          background-color: var(--el-fill-color-lighter) !important;
          border-bottom: 2px solid var(--el-border-color);
        }
      }

      .el-table__body {
        tr {
          &:hover {
            background-color: var(--el-fill-color-light);
          }
        }

        td {
          padding: 12px 8px;
          color: var(--el-text-color-primary);
          // 覆盖通用 td 样式
          background-color: var(--el-bg-color) !important;
          border-bottom: 1px solid var(--el-border-color-lighter);
        }
      }

      .el-input,
      .el-select {
        width: 100%;

        /* stylelint-disable-next-line no-descending-specificity */
        .el-input__wrapper {
          border: 1px solid var(--el-border-color);
          border-radius: 4px;
          box-shadow: none;

          &:hover {
            border-color: var(--el-color-primary);
          }

          &.is-focus {
            border-color: var(--el-color-primary);
            box-shadow: 0 0 0 2px var(--el-color-primary-light-8);
          }
        }
      }

      .el-checkbox {
        .el-checkbox__input.is-checked .el-checkbox__inner {
          background-color: var(--el-color-primary);
          border-color: var(--el-color-primary);
        }
      }

      .design-table-cell-text {
        padding: 4px 8px;
        cursor: pointer;
        border-radius: 4px;
        transition: background-color 0.2s;

        &:hover {
          background-color: var(--el-fill-color-light);
        }
      }
    }
  }
}

// 自定义滚动条样式
:deep(.el-table__body-wrapper) {
  &::-webkit-scrollbar {
    width: 4px;
    height: 4px;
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

.table-manage-container .open-table-wrapper {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;

  .table-header {
    flex-shrink: 0;

    :deep(.el-input .el-input__wrapper) {
      border: none !important;
    }
    :deep(.el-table__body td) {
      padding: 2px 0 !important;
    }
    :deep(.el-select .el-select__wrapper) {
      padding: 0 !important;
      box-shadow: none !important;
    }
    :deep(.el-input .el-input__wrapper.is-focus) {
      box-shadow: none !important;
    }
  }

  .table-wrapper {
    flex: 1;
    min-height: 0;
    overflow: auto;
  }

  .table-pagination {
    position: sticky;
    bottom: 0;
    z-index: 10;
    display: flex;
    flex-shrink: 0;
    justify-content: flex-end;
    padding: 16px;
    background-color: var(--el-bg-color);
  }
}

.table-manage-container .table-editor .table-header .el-table .el-table__cell {
  text-align: left !important;
}

// 目录提示文字样式
.dir-tip {
  font-size: 12px;
  color: #909399;
}

// 查询编辑器样式
.query-editor-wrapper {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 16px;
  background-color: var(--el-bg-color);
  :deep(.gutter-vertical) {
    cursor: n-resize !important;
  }

  .query-toolbar {
    display: flex;
    gap: 10px;
    align-items: center;
    padding-bottom: 12px;
    margin-bottom: 12px;
    border-bottom: 1px solid var(--el-border-color-lighter);
  }

  .query-editor-container {
    display: flex;
    flex-direction: column;
    height: 100%;

    .query-codemirror {
      height: 100%;

      :deep(.CodeMirror) {
        height: 100%;
        font-family: "Consolas", "Monaco", "Courier New", monospace;
        font-size: 14px;
        border: 1px solid var(--el-border-color);
        border-radius: 4px;

        .CodeMirror-scroll {
          min-height: 100%;
        }

        .CodeMirror-lines {
          padding: 12px 0;
        }

        .CodeMirror-line {
          padding: 0 12px;
        }

        .CodeMirror-gutters {
          background-color: var(--el-fill-color-lighter);
          border-right: 1px solid var(--el-border-color);
        }

        &.CodeMirror-focused {
          border-color: var(--el-color-primary);
        }
      }
    }
  }

  // 查询结果tabs容器
  .query-results-tabs {
    display: flex;
    flex-direction: column;
    height: 100%;

    .query-results-tabs-inner {
      display: flex;
      flex-direction: column;
      height: 100%;

      :deep(.el-tabs__content) {
        flex: 1;
        overflow: hidden;

        .el-tab-pane {
          height: 100%;
          overflow: hidden;
        }
      }
    }
  }

  // 查询结果显示区域
  .query-results-container {
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;

    .query-error-table {
      height: 100%;

      :deep(.el-table) {
        height: 100%;
      }
    }

    .query-results-table {
      display: flex;
      flex-direction: column;
      height: 100%;
      overflow: hidden;

      .query-results-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 16px;
        margin-bottom: 16px;
        background-color: var(--el-fill-color-lighter);
        border: 1px solid var(--el-border-color-lighter);
        border-radius: 8px;

        .query-results-title {
          font-size: 18px;
          font-weight: 600;
          color: #000000;
        }

        .query-results-actions {
          display: flex;
          gap: 12px;
        }
      }

      :deep(.el-input__wrapper) {
        outline: none !important;
        border: none !important;
        border-radius: 0;
        box-shadow: none !important;
      }
      :deep(.el-input__wrapper.is-focus) {
        outline: none !important;
        border: none !important;
        box-shadow: none !important;
      }

      :deep(.el-input__inner) {
        height: auto;
        padding: 0;
      }

      .query-results-el-table {
        flex: 1;
        overflow: hidden;

        :deep(.el-table__body-wrapper) {
          user-select: none;
        }

        // 禁用行hover背景色
        :deep(.el-table__body) {
          tr:hover {
            background-color: transparent !important;

            td {
              background-color: transparent !important;
            }
          }
        }

        // 表头样式 - 与打开表保持一致
        :deep(.el-table__header) {
          background-color: var(--el-fill-color-lighter);

          th {
            background-color: var(--el-fill-color-lighter);
            border-bottom: 2px solid var(--el-border-color);
          }
        }

        :deep(.cell-content) {
          display: flex;
          align-items: center;
          width: 100%;
          min-height: 23px;
          padding: 0;

          .cell-text {
            // 覆盖通用 .cell-text 样式
            padding: 0;
          }

          .cell-input {
            // 覆盖通用 .cell-input 样式
            :deep(.el-input__wrapper) {
              min-height: 23px;
              padding: 4px 8px;
              outline: none;
              border: none;
              border-radius: 0;
              box-shadow: none;
            }

            :deep(.el-input__inner) {
              height: auto;
              padding: 0;
              line-height: 1.5;
            }
          }
        }
      }
    }
  }

  .query-results-empty {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
  }

  .query-info-container {
    height: 100%;
    padding: 16px;
    overflow-y: auto;

    .query-sql-preview {
      max-height: 200px;
      padding: 12px;
      margin: 0;
      overflow-y: auto;
      font-family: "Consolas", "Monaco", "Courier New", monospace;
      font-size: 12px;
      word-break: break-all;
      white-space: pre-wrap;
      background-color: var(--el-fill-color-lighter);
      border-radius: 4px;
    }
  }
}

// String编辑界面样式
.string-editor-wrapper {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 10px;
  padding-right: 0;
  background-color: var(--el-bg-color);
  :deep(.el-input--small .el-input__wrapper) {
    padding-left: 1px;
  }
  .string-editor-field {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 10px;

    .string-editor-label {
      font-size: 14px;
      font-weight: 500;
      color: var(--el-text-color-regular);
    }

    .string-editor-input {
      flex-shrink: 0;
    }

    .string-value-wrapper {
      position: relative;
      flex: 1;
      min-height: 0;

      .string-editor-textarea {
        width: 100%;
        height: 100%;

        :deep(.el-textarea__inner) {
          padding-right: 40px;
          font-family: "Consolas", "Monaco", "Courier New", monospace;
          font-size: 14px;
          line-height: 1.6;
          resize: none;
        }
      }

      .copy-value-btn {
        position: absolute;
        top: 8px;
        right: 8px;
        z-index: 10;
        padding: 4px;
      }
    }
  }
}

// List/Set/Zset/Hash编辑界面样式
.listOrOther-editor-wrapper {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 10px;
  padding-right: 0;
  background-color: var(--el-bg-color);

  :deep(.el-input--small .el-input__wrapper) {
    padding-left: 1px;
  }

  .list-editor-field {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
    margin-top: 10px;

    .list-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 0;
      margin-bottom: 10px;
      border-bottom: 1px solid var(--el-border-color-lighter);

      .toolbar-left {
        display: flex;
        gap: 8px;
        align-items: center;

        .filter-tag {
          margin-left: 4px;
        }
      }

      .toolbar-right {
        display: flex;
        gap: 4px;
        align-items: center;
      }
    }

    .list-table {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-height: 0;

      :deep(.el-table) {
        display: flex;
        flex: 1;
        flex-direction: column;
      }

      :deep(.el-table__inner-wrapper) {
        display: flex;
        flex: 1;
        flex-direction: column;
        min-height: 0;
      }

      :deep(.el-table__header-wrapper) {
        flex-shrink: 0;
      }

      :deep(.el-table__body-wrapper) {
        flex: 1;
        min-height: 0;
        overflow-x: auto;
        overflow-y: auto;
      }
    }
  }
}

// 自定义表格容器样式
.custom-table-container {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

// 固定表头容器
.custom-table-header-wrapper {
  flex-shrink: 0;
  margin-right: 4px;
  overflow-y: hidden;
  background-color: var(--el-fill-color-lighter);
  border-bottom: 1px solid var(--el-border-color);

  // 有数据时隐藏横向滚动条
  &.has-data {
    overflow-x: hidden;
  }

  // 没有数据时显示横向滚动条
  &.no-data {
    overflow-x: auto;
  }
  &::-webkit-scrollbar {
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

// 可滚动表体容器
.custom-table-body-wrapper {
  flex: 1;
  min-height: 0;
  overflow: auto;

  &::-webkit-scrollbar {
    width: 4px;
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

// 自定义表格样式
.custom-table {
  width: 100%;
  -webkit-user-select: none;
  -moz-user-select: none;
  -ms-user-select: none;
  user-select: none;
  table-layout: auto;
  border-collapse: collapse;
  border: 1px solid var(--el-border-color);

  thead {
    background-color: var(--el-fill-color-lighter);

    /* stylelint-disable-next-line no-descending-specificity */
    th {
      position: relative;
      padding: 8px;
      font-weight: 600;
      color: #000000;
      text-align: left;
      white-space: nowrap;
      -webkit-user-select: none;
      -moz-user-select: none;
      -ms-user-select: none;
      user-select: none;
      border: 1px solid var(--el-border-color);
      border-bottom: 1px solid var(--el-border-color);
    }
  }

  tbody {
    /* stylelint-disable-next-line no-descending-specificity */
    tr {
      cursor: pointer;
      -webkit-user-select: none;
      -moz-user-select: none;
      -ms-user-select: none;
      user-select: none;

      /* stylelint-disable-next-line no-descending-specificity */
      &:hover {
        background-color: var(--el-fill-color-light);
      }

      &.row-selected {
        background-color: var(--el-color-primary-light-9);
      }
    }

    /* stylelint-disable-next-line no-descending-specificity */
    td {
      padding: 0;
      white-space: nowrap;
      -webkit-user-select: none;
      -moz-user-select: none;
      -ms-user-select: none;
      user-select: none;
      border: 1px solid var(--el-border-color-lighter);

      &.selected-cell {
        background-color: var(--el-color-primary-light-8);
      }
    }
  }
}

// 打开表选中单元格样式
.open-table {
  // 禁止表格本身产生滚动条
  :deep(.el-table) {
    // 移除表格的默认高度限制
    height: auto !important;
    overflow: visible !important;
  }

  :deep(.el-table--default .cell) {
    padding: 0 4px;
  }

  // 设置表格布局为自动，支持列宽自适应
  // 确保表头和表体在同一个滚动上下文中
  :deep(.el-table__inner-wrapper) {
    display: block !important;
    overflow: visible !important;
    table-layout: auto !important;
  }

  :deep(.el-table__header-wrapper) {
    position: relative;
    width: 100%;
    margin: 0 !important;
    overflow: visible !important;
    background-color: var(--el-fill-color-lighter);

    table {
      width: 100% !important;
      margin: 0 !important;
      table-layout: auto !important;
    }
  }

  :deep(.el-table__body-wrapper) {
    position: relative;
    width: 100%;
    margin: 0 !important;
    overflow: visible !important;
    user-select: none;

    table {
      width: 100% !important;
      margin: 0 !important;
      table-layout: auto !important;
    }
  }

  // 确保表头和表体的列对齐
  :deep(.el-table__header),
  :deep(.el-table__body) {
    table-layout: auto !important;
  }

  // 表头单元格和内容单元格自动宽度
  :deep(.el-table__header th),
  :deep(.el-table__body td) {
    width: auto !important;
    min-width: fit-content;
    white-space: nowrap;
  }

  // 禁止表格本身产生滚动条
  :deep(.el-table__body) {
    overflow: visible !important;
  }

  // 确保表头单元格内容完全显示
  :deep(.el-table__header th) {
    overflow: visible !important;
    white-space: nowrap !important;
  }

  :deep(.selected-cell) {
    position: relative;
  }

  :deep(.cell-content) {
    // cursor: default;
    display: flex;
    align-items: center;
    width: 100%;
    min-height: 23px;
    padding: 0;
  }
}

// 行信息弹窗 grid 布局
.row-info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
  max-height: 60vh;
  overflow-y: auto;

  .row-info-item {
    display: flex;
    flex-direction: column;
    background-color: var(--el-bg-color);
    border: 1px solid #dcdcdc;
    border-radius: 4px;
    transition: all 0.2s;
    &:hover {
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
    }

    .row-info-label {
      display: flex;
      gap: 4px;
      align-items: center;
      min-height: 32px;
      padding: 8px 12px;
      font-size: 12px;
      font-weight: 600;
      color: var(--el-text-color-primary);
      background-color: var(--el-fill-color-lighter);
      border-bottom: 1px solid var(--el-border-color-lighter);
    }

    .row-info-value {
      display: flex;
      align-items: center;
      min-height: 32px;
      padding: 8px 12px;
      font-size: 13px;
      line-height: 1.5;
      color: var(--el-text-color-regular);
      word-break: break-all;
    }
  }
}

// 响应式调整
@media (max-width: 1200px) {
  .row-info-grid {
    grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  }
}

@media (max-width: 768px) {
  .row-info-grid {
    grid-template-columns: 1fr;
  }
}
.header-type {
  margin-top: 2px;
  font-size: 10px;
  font-weight: normal;
  color: #909399;
}
.table-header-cell {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  line-height: 1.5;

  .header-name {
    font-size: 16px;
    font-weight: 600;
    line-height: 23px; // 与Element Plus默认表头行高一致
    color: #000000;
  }
}
// String类型tab的特殊样式
.string-tab-label {
  display: inline-block;
  padding: 4px 12px;
  font-size: 12px;
  font-weight: 600;
  color: #369fff;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  background-color: #c9eeff;
  border-radius: 4px;
}
</style>
