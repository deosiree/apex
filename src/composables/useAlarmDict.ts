import type { TagProps } from "element-plus";
import AlarmAPI from "@/api/system/alarm.api";
export interface DictState {
  alarmLevels: any[];
  alarmGroups: any[];
}
/**
 * 告警字典数据管理函数
 * 用于管理和获取告警相关的字典数据，包括告警等级、告警组、告警组件和命名空间等信息
 * @returns 返回包含状态数据和操作方法的对象
 */
export function useAlarmDict() {
  // 使用reactive创建响应式状态对象，包含各类告警字典数据和加载状态
  const state = reactive<DictState>({
    alarmLevels: [], // 告警等级列表
    alarmGroups: [],
  });

  /**
   * 加载告警字典数据
   * 从后端API获取各类告警字典数据并更新到状态中
   */
  const loadDictData = async () => {
    try {
      const res = await AlarmAPI.condition(); // 调用API获取数据
      // 假设接口返回结构为 { alarmLevels: [], alarmGroups: [], ... }
      // 更新各个字典数据，如果API返回对应字段则使用返回值，否则使用空数组
      state.alarmLevels = res.alarmLevels || [];
      state.alarmGroups = res.alarmGroups || [];
    } catch (error) {
      console.error("Failed to load alarm dictionaries:", error); // 错误处理
    }
  };

  /**
   * 辅助方法：根据 ID 获取告警等级名称
   * 用于表格展示：例如传入 "1" 返回 "紧急"
   * @param id - 告警等级的ID
   * @returns 返回对应的告警等级名称，如果未找到则返回原ID
   */
  const getLevelName = (id: string | number) => {
    return state.alarmLevels.find((i) => String(i.id) === String(id))?.levelName || id;
  };

  /**
   * 辅助方法：获取等级对应的标签样式 (Element Plus Tag)
   * @param id - 告警等级的ID
   * @returns 返回对应的标签样式类型，如'danger'、'warning'等
   */
  const getLevelTagType = (id: string | number): TagProps["type"] => {
    const map: Record<string, TagProps["type"]> = {
      "1": "danger", // 紧急
      "2": "warning", // 重要
      "3": "primary", // 次要
      "4": "success", // 一般
      "5": "info", // 告知
    };
    return map[String(id)] || "info";
  };

  // 返回响应式状态和操作方法，使用toRefs确保解构后仍保持响应性
  return {
    ...toRefs(state),
    loadDictData,
    getLevelName,
    getLevelTagType,
  };
}
