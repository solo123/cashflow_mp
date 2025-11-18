// app.js
const { api } = require('./utils/api.js')

App({
  onLaunch() {
    // 展示本地存储能力
    const logs = wx.getStorageSync('logs') || []
    logs.unshift(Date.now())
    wx.setStorageSync('logs', logs)

    // 自动登录
    this.autoLogin()
  },

  // 自动登录
  autoLogin() {
    wx.showLoading({
      title: '登录中...',
      mask: true
    })

    api.login()
      .then(res => {
        console.log('登录成功', res)
        this.globalData.userInfo = res.data.user
        wx.hideLoading()
      })
      .catch(err => {
        console.error('登录失败', err)
        wx.hideLoading()
        wx.showToast({
          title: '登录失败',
          icon: 'none'
        })
      })
  },

  globalData: {
    userInfo: null
  }
})
