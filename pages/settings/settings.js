// pages/settings/settings.js
const { api, clearToken } = require('../../utils/api.js')

Page({
  data: {
    avatar: 'https://dummyimage.com/200x200/eeeeee/999999.png&text=Avatar',
    showName: '用户',
    loginName: '-',
    lastLoginText: '-',
    profitRateDisplay: '-',
    profitRateValue: 0,
    
    // 弹窗相关
    showProfitDialog: false,
    profitInput: '',
    showEditDialog: false,
    editFieldName: '',
    editValue: '',
    editFieldKey: ''
  },

  // 打开编辑弹窗
  openEditDialog(e) {
    const field = e.currentTarget.dataset.field
    const fieldName = {
      'showName': '用户名',
      'loginName': '用户登录名',
      'profitRate': '利润率'
    }[field]
    const value = this.data[field]

    this.setData({
      showEditDialog: true,
      editFieldName: fieldName,
      editValue: value,
      editFieldKey: field
    })
  },

  // 关闭编辑弹窗
  closeEditDialog() {
    this.setData({
      showEditDialog: false
    })
  },

  // 阻止事件冒泡
  stopPropagation() {},

  // 编辑输入
  onEditInput(e) {
    this.setData({
      editValue: e.detail.value
    })
  },

  // 保存编辑
  saveEdit() {
    const { editFieldKey, editValue } = this.data
    
    // 验证输入
    if (!editValue || editValue.trim() === '') {
      wx.showToast({
        title: '请输入' + this.data.editFieldName,
        icon: 'none'
      })
      return
    }

    wx.showLoading({
      title: '保存中...',
      mask: true
    })

    // 将前端字段名转换为后端API字段名（camelCase -> snake_case）
    const fieldMap = {
      'showName': 'show_name',
      'loginName': 'login_name'
    }
    
    const apiFieldName = fieldMap[editFieldKey] || editFieldKey
    const data = {}
    data[apiFieldName] = editValue.trim()

    api.updateUserInfo(data)
      .then(() => {
        wx.showToast({
          title: '保存成功',
          icon: 'success',
          duration: 1500
        })
        
        // 更新本地数据
        this.setData({
          [editFieldKey]: editValue.trim(),
          showEditDialog: false
        })
        
        // 刷新用户数据以确保数据同步
        setTimeout(() => {
          this.loadData()
        }, 500)
      })
      .catch(err => {
        console.error('保存失败', err)
        wx.showToast({
          title: err.message || '保存失败',
          icon: 'none',
          duration: 2000
        })
      })
      .finally(() => {
        wx.hideLoading()
      })
  },

  onLoad() {
    this.loadData()
  },

  // 用户名输入
  onShowNameInput(e) {
    this.setData({
      showName: e.detail.value
    })
  },

  // 用户登录名输入
  onLoginNameInput(e) {
    this.setData({
      loginName: e.detail.value
    })
  },

  // 保存用户信息
  saveUserInfo() {
    console.log('save userinfo!')
    const { showName, loginName, profitRateValue } = this.data
    wx.showLoading({
      title: '保存中...',
      mask: true
    })

    api.updateUserInfo({
      show_name: showName,
      login_name: loginName,
      profit_rate: profitRateValue
    })
      .then(() => {
        wx.showToast({
          title: '保存成功',
          icon: 'success'
        })
      })
      .catch(err => {
        console.error('保存失败', err)
        wx.showToast({
          title: '保存失败',
          icon: 'none'
        })
      })
      .finally(() => {
        wx.hideLoading()
      })
  },

  loadData() {
    wx.showLoading({
      title: '加载中...',
      mask: true
    })

    Promise.all([
      api.getUserInfo()
    ])
      .then(([userRes]) => {
        const user = (userRes && userRes.data) || {}

        const avatar = user.avatar || user.avatar_url || this.data.avatar
        const showName = user.show_name || '-'
        const loginName = user.login_name || '-'

        const lastLoginAt = user.last_login_at || user.last_login || user.lastLoginAt || null
        const lastLoginText = lastLoginAt ? this.formatDateTime(new Date(lastLoginAt)) : '-'

        const profitRateValue = user.profit_rate
        const profitRateDisplay = `${profitRateValue.toFixed(2)}%`

        this.setData({
          avatar,
          showName,
          loginName,
          lastLoginText,
          profitRateValue,
          profitRateDisplay,
          profitInput: String(profitRateValue.toFixed(2))
        })

        wx.hideLoading()
      })
      .catch(err => {
        console.error('加载个人信息失败', err)
        wx.hideLoading()
        wx.showToast({
          title: err.message || '加载失败',
          icon: 'none'
        })
      })
  },

  formatDateTime(date) {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    const hh = String(date.getHours()).padStart(2, '0')
    const mm = String(date.getMinutes()).padStart(2, '0')
    const ss = String(date.getSeconds()).padStart(2, '0')
    return `${y}-${m}-${d} ${hh}:${mm}:${ss}`
  },

  onResetPassword() {
    wx.showModal({
      title: '重置密码',
      content: '请联系管理员或在后端接口就绪后在此实现。',
      showCancel: false
    })
  },

  onLogout() {
    wx.showModal({
      title: '确认退出',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          try {
            clearToken()
          } catch (e) {
            console.warn('清除 Token 失败', e)
          }
          wx.reLaunch({
            url: '/pages/index/index'
          })
        }
      }
    })
  },
  
  // 事件处理：利润率编辑
  openProfitDialog() {
    this.setData({ showProfitDialog: true, profitInput: String((this.data.profitRateValue ?? 0).toFixed(2)) })
  },
  closeProfitDialog() {
    this.setData({ showProfitDialog: false })
  },
  noop() {},
  onProfitInput(e) {
    let v = e.detail.value || ''
    // 仅允许数字和一个小数点，最多两位小数
    v = v.replace(/[^\d.]/g, '')
    const parts = v.split('.')
    if (parts.length > 2) v = parts[0] + '.' + parts.slice(1).join('')
    if (parts.length === 2 && parts[1].length > 2) v = parts[0] + '.' + parts[1].slice(0, 2)
    this.setData({ profitInput: v })
  },
  confirmProfit() {
    const val = parseFloat(this.data.profitInput)
    if (isNaN(val) || val < 0) {
      wx.showToast({ title: '请输入正确的百分比', icon: 'none' })
      return
    }

    wx.showLoading({
      title: '保存中...',
      mask: true
    })

    // 调用API保存利润率
    api.updateUserInfo({
      profit_rate: val
    })
      .then(() => {
        wx.showToast({
          title: '保存成功',
          icon: 'success',
          duration: 1500
        })
        
        // 更新本地数据
        this.setData({
          profitRateValue: val,
          profitRateDisplay: `${val.toFixed(2)}%`,
          showProfitDialog: false
        })
        
        // 刷新用户数据以确保数据同步
        setTimeout(() => {
          this.loadData()
        }, 500)
      })
      .catch(err => {
        console.error('保存利润率失败', err)
        wx.showToast({
          title: err.message || '保存失败',
          icon: 'none',
          duration: 2000
        })
      })
      .finally(() => {
        wx.hideLoading()
      })
  }
})


