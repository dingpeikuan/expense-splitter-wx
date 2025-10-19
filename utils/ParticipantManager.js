/**
 * 参与者管理器模块
 * 负责管理参与者相关的数据和操作
 */

/**
 * 参与者管理器类
 */
const ParticipantManager = function(dataManager) {
  this.dataManager = dataManager;
  
  /**
   * 添加参与者
   * @param {string} name - 参与者名称
   * @returns {Object|null} 添加的参与者对象或null
   */
  this.addParticipant = function(name) {
    if (!name || name.trim() === '') {
      return null;
    }
    
    const participants = this.dataManager.getAllParticipants();
    
    // 检查是否已存在相同名称的参与者
    if (participants.some(p => p.name === name.trim())) {
      return null;
    }
    
    const newParticipant = {
      id: Date.now().toString(),
      name: name.trim(),
      amount: 0
    };
    
    participants.push(newParticipant);
    this.dataManager.setAllParticipants(participants);
    
    return newParticipant;
  };
  
  /**
   * 移除参与者
   * @param {string} participantId - 参与者ID
   * @returns {boolean} 是否成功移除
   */
  this.removeParticipant = function(participantId) {
    const participants = this.dataManager.getAllParticipants();
    const filteredParticipants = participants.filter(p => p.id !== participantId);
    
    if (filteredParticipants.length === participants.length) {
      return false;
    }
    
    this.dataManager.setAllParticipants(filteredParticipants);
    return true;
  };
  
  /**
   * 获取所有参与者
   * @returns {Array} 参与者数组
   */
  this.getAllParticipants = function() {
    return this.dataManager.getAllParticipants();
  };
  
  /**
   * 根据ID获取参与者
   * @param {string} participantId - 参与者ID
   * @returns {Object|null} 参与者对象或null
   */
  this.getParticipantById = function(participantId) {
    const participants = this.getAllParticipants();
    return participants.find(p => p.id === participantId) || null;
  };
  
  /**
   * 根据名称获取参与者
   * @param {string} name - 参与者名称
   * @returns {Object|null} 参与者对象或null
   */
  this.getParticipantByName = function(name) {
    const participants = this.getAllParticipants();
    return participants.find(p => p.name === name) || null;
  };
  
  /**
   * 更新参与者信息
   * @param {string} participantId - 参与者ID
   * @param {Object} updates - 更新的信息
   * @returns {boolean} 是否更新成功
   */
  this.updateParticipant = function(participantId, updates) {
    const participants = this.dataManager.getAllParticipants();
    const index = participants.findIndex(p => p.id === participantId);
    
    if (index === -1) {
      return false;
    }
    
    // 如果更新了名称，检查是否重复
    if (updates.name && 
        updates.name.trim() !== participants[index].name && 
        participants.some(p => p.name === updates.name.trim())) {
      return false;
    }
    
    participants[index] = {
      ...participants[index],
      ...updates,
      name: updates.name ? updates.name.trim() : participants[index].name
    };
    
    this.dataManager.setAllParticipants(participants);
    return true;
  };
  
  /**
   * 清空所有参与者
   * @returns {boolean} 是否清空成功
   */
  this.clearAllParticipants = function() {
    return this.dataManager.setAllParticipants([]);
  };
};

module.exports = ParticipantManager;