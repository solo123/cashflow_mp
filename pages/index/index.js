// pages/index/index.js
const { api, API_BASE_URL, getToken } = require('../../utils/api.js')

Page({
  data: {
    currentTab: 'detail',
    monthProfit: '0.00',
    monthBalance: '0.00',
    monthExpense: '0.00',
    monthIncome: '0.00',
    recordGroups: [],
    isRecording: false,
    recorderManager: null
  },

  onLoad() {
    this.ensureLogin()
    this.initRecorder()
  },

  // 初始化录音管理器
  initRecorder() {
    const recorderManager = wx.getRecorderManager()
    this.setData({ recorderManager })

    // 录音开始事件
    recorderManager.onStart(() => {
      console.log('录音开始')
      this.setData({ isRecording: true })
    })

    // 录音结束事件
    recorderManager.onStop((res) => {
      console.log('录音结束', res)
      this.setData({ isRecording: false })
      const { tempFilePath } = res
      if (tempFilePath) {
        console.log('录音文件路径:', tempFilePath)
        const fileExtension = tempFilePath.split('.').pop().toLowerCase()
        console.log('录音文件格式:', fileExtension)
        this.uploadVoiceFile(tempFilePath)
      }
    })

    // 录音错误事件
    recorderManager.onError((err) => {
      console.error('录音错误', err)
      this.setData({ isRecording: false })
      wx.showToast({
        title: '录音失败',
        icon: 'none'
      })
    })
  },

  onShow() {
    // 每次显示页面时刷新数据（从添加记录页面返回时）
    const token = require('../../utils/api.js').getToken()
    if (token) {
      this.loadData()
    }
  },

  // 确保用户已登录
  ensureLogin() {
    wx.showLoading({
      title: '加载中...',
      mask: true
    })

    api.login()
      .then(() => {
        console.log('登录成功')
        this.loadData()
      })
      .catch(err => {
        console.error('登录失败', err)
        wx.hideLoading()
        wx.showToast({
          title: '登录失败，请重试',
          icon: 'none',
          duration: 2000
        })
      })
  },

  // 加载所有数据
  loadData() {
    wx.showLoading({
      title: '加载中...',
      mask: true
    })

    // 并行加载余额和记录
    Promise.all([
      api.getBalance(),
      api.getRecords()
    ])
      .then(([balanceRes, recordsRes]) => {
        console.log('余额数据:', balanceRes)
        console.log('记录数据:', recordsRes)

        // 更新统计数据
        if (balanceRes.data) {
          this.setData({
            monthProfit: parseFloat(balanceRes.data.profit_balance || 0).toFixed(2),
            monthBalance: parseFloat(balanceRes.data.fund_balance || 0).toFixed(2),
            monthExpense: parseFloat(balanceRes.data.expense_balance || 0).toFixed(2),
            monthIncome: parseFloat(balanceRes.data.income_balance || 0).toFixed(2)
          })
        }

        // 处理记录数据
        if (recordsRes.data && recordsRes.data.records && Array.isArray(recordsRes.data.records)) {
          const records = this.convertRecords(recordsRes.data.records)
          const groupedRecords = this.groupRecordsByDate(records)
          this.setData({
            recordGroups: groupedRecords
          })
        }

        wx.hideLoading()
      })
      .catch(err => {
        console.error('加载数据失败', err)
        wx.hideLoading()
        wx.showToast({
          title: err.message || '加载失败',
          icon: 'none'
        })
      })
  },

  // 转换API记录为页面需要的格式
  convertRecords(apiRecords) {
    return apiRecords.map(record => {
      // 解析 created_at 为日期
      const createdDate = new Date(record.created_at)

      return {
        id: record.id,
        type: record.type,
        category: record.note || (record.type === 'income' ? '收入' : '支出'),
        amount: parseFloat(record.amount).toFixed(2),
        profit: record.profit_amount && parseFloat(record.profit_amount) > 0
          ? parseFloat(record.profit_amount).toFixed(2)
          : null,
        date: this.formatDate(createdDate),
        timestamp: createdDate.getTime()
      }
    })
  },


  // 按日期分组
  groupRecordsByDate(records) {
    const groups = {}
    const today = this.formatDate(new Date())
    const yesterday = this.formatDate(new Date(Date.now() - 24 * 60 * 60 * 1000))

    records.forEach(record => {
      const date = record.date
      if (!groups[date]) {
        groups[date] = {
          date: date,
          dateLabel: this.getDateLabel(date, today, yesterday),
          records: []
        }
      }
      groups[date].records.push(record)
    })

    // 转换为数组并按日期排序
    return Object.values(groups).sort((a, b) => {
      return new Date(b.date) - new Date(a.date)
    })
  },

  // 获取日期标签
  getDateLabel(date, today, yesterday) {
    if (date === today) return '今天'
    if (date === yesterday) return '昨天'

    // 解析日期字符串 YYYY-MM-DD
    const parts = date.split('-')
    return `${parseInt(parts[1])}月${parseInt(parts[2])}日`
  },

  // 格式化日期
  formatDate(date) {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  },

  // 切换标签页
  switchTab(e) {
    const tab = e.currentTarget.dataset.tab

    if (tab === 'stats') {
      wx.showToast({
        title: '统计页面开发中',
        icon: 'none'
      })
    } else if (tab === 'profile') {
      wx.navigateTo({
        url: '/pages/settings/settings'
      })
    }

    this.setData({
      currentTab: tab
    })
  },

  // 开始录音（按下按钮）
  startVoiceRecording() {
    const { recorderManager } = this.data
    if (!recorderManager) return

    // 检查是否已有录音在进行
    if (this.data.isRecording) {
      return
    }

    // 开始录音
    const recordOptions = {
      duration: 60000, // 最长录音时间 60 秒
      sampleRate: 16000, // 采样率 16kHz
      numberOfChannels: 1, // 单声道
      encodeBitRate: 96000, // 编码比特率
      format: 'mp3', // 明确指定为 mp3 格式
      frameSize: 50 // 帧大小
    }
    
    console.log('开始录音，配置:', recordOptions)
    recorderManager.start(recordOptions)
  },

  // 停止录音（松开按钮）
  stopVoiceRecording() {
    const { recorderManager } = this.data
    if (!recorderManager || !this.data.isRecording) {
      return
    }

    // 停止录音
    recorderManager.stop()
  },

  // 上传语音文件
  uploadVoiceFile(tempFilePath) {
    wx.showLoading({
      title: '上传中...',
      mask: true
    })

    const token = getToken()
    if (!token) {
      wx.hideLoading()
      wx.showToast({
        title: '未登录，请先登录',
        icon: 'none'
      })
      return
    }

    const fileExtension = tempFilePath.split('.').pop().toLowerCase()
    this.doUploadFile(tempFilePath, token, fileExtension)
  },

  // 执行文件上传
  doUploadFile(tempFilePath, token, fileExtension) {
    wx.uploadFile({
      url: `${API_BASE_URL}/api/upload_voice`,
      filePath: tempFilePath,
      name: 'voice',
      header: {
        'Authorization': `Bearer ${token}`
      },
      success: (uploadRes) => {
        try {
          const result = typeof uploadRes.data === 'string' 
            ? JSON.parse(uploadRes.data) 
            : uploadRes.data

          if (result.success) {
            // 上传成功后，跳转到添加记录页面
            // 如果后端返回了分析结果，可以通过页面参数传递
            const { data } = result
            let url = '/pages/add-record/add-record'
            
            // 如果分析成功，将数据通过参数传递
            if (data.analysis && data.analysis.success) {
              const analysis = data.analysis
              const recordType = analysis.type === '收入' ? 'income' : 'expense'
              const amount = analysis.amount ? parseFloat(analysis.amount).toFixed(2) : ''
              const note = analysis.note || ''
              url += `?type=${recordType}&amount=${amount}&note=${encodeURIComponent(note)}`
            }
            // 如果只有识别成功，传递识别文本
            else if (data.recognition && data.recognition.success && data.recognition.text) {
              url += `?note=${encodeURIComponent(data.recognition.text)}`
            }

            wx.hideLoading()
            wx.showToast({
              title: '上传成功',
              icon: 'success',
              duration: 1000
            })

            // 延迟跳转，让用户看到成功提示
            setTimeout(() => {
              wx.navigateTo({
                url: url
              })
            }, 1000)
          } else {
            wx.hideLoading()
            wx.showToast({
              title: result.error || '上传失败',
              icon: 'none',
              duration: 2000
            })
          }
        } catch (e) {
          console.error('解析响应失败', e)
          wx.hideLoading()
          if (uploadRes.statusCode >= 200 && uploadRes.statusCode < 300) {
            // 即使解析失败，也跳转到添加记录页面
            wx.showToast({
              title: '上传成功',
              icon: 'success',
              duration: 1000
            })
            setTimeout(() => {
              wx.navigateTo({
                url: '/pages/add-record/add-record'
              })
            }, 1000)
          } else {
            wx.showToast({
              title: '处理失败',
              icon: 'none'
            })
          }
        }
      },
      fail: (uploadErr) => {
        console.error('语音上传失败', uploadErr)
        wx.hideLoading()
        wx.showToast({
          title: uploadErr.errMsg || '上传失败',
          icon: 'none',
          duration: 2000
        })
      }
    })
  }
})
