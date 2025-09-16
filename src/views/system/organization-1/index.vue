<template>
  <div class="app-container">
    <div class="h-full flex">
      <div class="mb-[16px] w-[320px] mr-[16px]">
        <OrgTree />
      </div>
      <div class="mb-[16px] flex-1 flex flex-col">
        <div class="content-top h-[94px] mb-[16px]">
          <div class="stats-container h-full">
            <div class="stat-item">
              <div class="stat-icon company-icon">
                <div class="i-svg:org_building"></div>
              </div>
              <div class="stat-content">
                <div class="stat-label">公司总数</div>
                <div class="stat-value">2</div>
              </div>
            </div>

            <div class="stat-item">
              <div class="stat-icon department-icon">
                <div class="i-svg:common-users-3"></div>
              </div>
              <div class="stat-content">
                <div class="stat-label">部门总数</div>
                <div class="stat-value">18</div>
              </div>
            </div>

            <div class="stat-item">
              <div class="stat-icon user-icon">
                <div class="i-svg:common-user-1"></div>
              </div>
              <div class="stat-content">
                <div class="stat-label">用户总数</div>
                <div class="stat-value">1,250</div>
              </div>
            </div>

            <div class="stat-item">
              <div class="stat-icon device-icon">
                <div class="i-svg:common-device-org"></div>
              </div>
              <div class="stat-content">
                <div class="stat-label">设备总数</div>
                <div class="stat-value">63</div>
              </div>
            </div>
          </div>
        </div>
        <div class="content-panel flex-1">
          <div class="welcome-container">
            <div class="welcome-icon">
              <div class="i-svg:org_top"></div>
            </div>
            <div class="welcome-text">
              <h2>欢迎使用组织管理</h2>
              <p>请从左侧选择组织节点查看详细信息</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import OrgTree from "./components/orgTree.vue";
</script>

<style scoped lang="scss">
.app-container {
  padding: 16px;
  overflow: hidden;

  .content-panel {
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--menu-background);
    border-radius: 8px;
    box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);

    .welcome-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;

      .welcome-icon {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 120px;
        height: 120px;
        margin-bottom: 24px;
        background: #ecf5ff;
        border-radius: 50%;

        div {
          font-size: 48px;
          color: #409eff;
        }
      }

      .welcome-text {
        h2 {
          margin: 0 0 12px 0;
          font-size: 24px;
          font-weight: 600;
        }

        p {
          margin: 0;
          font-size: 16px;
          line-height: 1.5;
          color: #606266;
        }
      }
    }
  }

  .stats-container {
    display: flex;
    // align-items: center;
    // justify-content: space-between;
    // height: 100%;
    // padding: 10px 20px;
    // background: #fff;
    .stat-item {
      display: flex;
      flex: 1;
      align-items: center;
      padding: 16px;
      margin-right: 16px;
      background: var(--menu-background);
      border-radius: 8px;
      box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
      &:last-child {
        margin-right: 0;
      }

      .stat-icon {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 56px;
        height: 56px;
        margin-right: 16px;

        div {
          font-size: 24px;
          color: #fff;
        }

        &.company-icon {
          background: #ecf5ff;
        }

        &.department-icon {
          background: #f0f9eb;
        }

        &.user-icon {
          background: #ecf5ff;
        }

        &.device-icon {
          background: #f0f9eb;
        }
      }

      .stat-content {
        display: flex;
        flex-direction: column;

        .stat-label {
          margin-bottom: 4px;
          font-size: 14px;
          color: #606266;
        }

        .stat-value {
          font-size: 24px;
          font-weight: 600;
          line-height: 1;
          color: #303133;
        }
      }
    }

    // .stat-divider {
    //   width: 1px;
    //   height: 40px;
    //   background: linear-gradient(to bottom, transparent, #e4e7ed, transparent);
    //   margin: 0 20px;
    // }
  }
}
</style>
