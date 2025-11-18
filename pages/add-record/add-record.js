// pages/add-record/add-record.js
const { api, API_BASE_URL, getToken } = require('../../utils/api.js')

Page({
  data: {
    type: 'expense', // 默认支出
    amount: '',
    note: '',
    isRecording: false,
    recorderManager: null
  },

  onLoad(options) {
    // 如果从首页传递了参数，自动填充
    if (options.type) {
      this.setData({
        type: options.type
      })
    }
    if (options.amount) {
      this.setData({
        amount: options.amount
      })
    }
    if (options.note) {
      this.setData({
        note: decodeURIComponent(options.note)
      })
    }

    // 初始化录音管理器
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
        // 检查文件路径和格式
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

  // 切换收支类型
  switchType(e) {
    const type = e.currentTarget.dataset.type
    this.setData({
      type: type
    })
  },

  // 金额输入
  onAmountInput(e) {
    let value = e.detail.value
    // 只保留数字和小数点
    value = value.replace(/[^\d.]/g, '')
    // 只保留一个小数点
    const parts = value.split('.')
    if (parts.length > 2) {
      value = parts[0] + '.' + parts.slice(1).join('')
    }
    // 限制小数点后两位
    if (parts.length === 2 && parts[1].length > 2) {
      value = parts[0] + '.' + parts[1].substring(0, 2)
    }
    this.setData({
      amount: value
    })
  },

  // 备注输入
  onNoteInput(e) {
    this.setData({
      note: e.detail.value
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
    // 明确指定格式为 mp3，避免在开发者工具中生成 webm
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

    // 检查文件格式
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
            const { data } = result
            
            // 处理语义分析结果
            if (data.analysis && data.analysis.success) {
              const analysis = data.analysis
              
              // 转换类型：'收入' -> 'income', '支出' -> 'expense'
              let recordType = 'expense' // 默认支出
              if (analysis.type === '收入') {
                recordType = 'income'
              } else if (analysis.type === '支出') {
                recordType = 'expense'
              }
              
              // 格式化金额为两位小数
              const formattedAmount = analysis.amount 
                ? parseFloat(analysis.amount).toFixed(2)
                : ''
              
              // 更新界面数据
              this.setData({
                type: recordType,
                amount: formattedAmount,
                note: analysis.note || ''
              })
              
              wx.showToast({
                title: '识别成功，已自动填充',
                icon: 'success',
                duration: 2000
              })
            } 
            // 如果只有识别成功，没有分析结果，将识别文本填入备注
            else if (data.recognition && data.recognition.success && data.recognition.text) {
              this.setData({
                note: data.recognition.text
              })
              
              wx.showToast({
                title: '识别成功，已填入备注',
                icon: 'success',
                duration: 2000
              })
            }
            // 如果识别和分析都失败，只提示上传成功
            else {
              wx.showToast({
                title: '上传成功',
                icon: 'success',
                duration: 1500
              })
            }
          } else {
            wx.showToast({
              title: result.error || '上传失败',
              icon: 'none',
              duration: 2000
            })
          }
        } catch (e) {
          console.error('解析响应失败', e)
          // 如果响应不是JSON格式，可能是上传成功但格式不对
          if (uploadRes.statusCode >= 200 && uploadRes.statusCode < 300) {
            wx.showToast({
              title: '上传成功',
              icon: 'success'
            })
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
        wx.showToast({
          title: uploadErr.errMsg || '上传失败',
          icon: 'none',
          duration: 2000
        })
      },
      complete: () => {
        wx.hideLoading()
      }
    })
  },

  // 提交记账
  submitRecord() {
    const { type, amount, note } = this.data

    // 验证金额
    if (!amount || parseFloat(amount) <= 0) {
      wx.showToast({
        title: '请输入正确的金额',
        icon: 'none'
      })
      return
    }

    wx.showLoading({
      title: '提交中...',
      mask: true
    })

    // 调用API添加记录
    api.addRecord(type, parseFloat(amount), note || '')
      .then(res => {
        console.log('记账成功', res)
        wx.hideLoading()
        wx.showToast({
          title: '记账成功',
          icon: 'success',
          duration: 1500
        })

        // 延迟返回首页
        setTimeout(() => {
          wx.navigateBack()
        }, 1500)
      })
      .catch(err => {
        console.error('记账失败', err)
        wx.hideLoading()
        wx.showToast({
          title: err.message || '记账失败',
          icon: 'none',
          duration: 2000
        })
      })
  },

  // 返回上一页
  goBack() {
    wx.navigateBack()
  }
})
