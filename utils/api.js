// API 配置和请求工具

// 配置后端服务地址（请根据实际情况修改）
const API_BASE_URL = 'http://localhost:3000'

// Token 存储键名
const TOKEN_KEY = 'auth_token'

/**
 * 微信登录并获取 JWT Token
 */
const login = () => {
  return new Promise((resolve, reject) => {
    // 获取微信登录 code
    wx.login({
      success: (res) => {
        if (res.code) {
          // 调用后端登录接口
          wx.request({
            url: `${API_BASE_URL}/api/login`,
            method: 'POST',
            data: {
              code: 'test' //res.code
            },
            success: (response) => {
              if (response.data.success && response.data.data.token) {
                // 存储 Token
                wx.setStorageSync(TOKEN_KEY, response.data.data.token)
                resolve(response.data)
              } else {
                reject(new Error(response.data.error || '登录失败'))
              }
            },
            fail: (err) => {
              reject(err)
            }
          })
        } else {
          reject(new Error('获取微信 code 失败'))
        }
      },
      fail: (err) => {
        reject(err)
      }
    })
  })
}

/**
 * 获取存储的 Token
 */
const getToken = () => {
  return wx.getStorageSync(TOKEN_KEY)
}

/**
 * 清除 Token
 */
const clearToken = () => {
  wx.removeStorageSync(TOKEN_KEY)
}

/**
 * 统一请求方法
 * @param {string} url - 请求路径（不包含 baseURL）
 * @param {string} method - 请求方法（GET/POST/PUT/DELETE）
 * @param {object} data - 请求数据
 * @param {boolean} needAuth - 是否需要认证
 */
const request = (url, method = 'GET', data = {}, needAuth = true) => {
  return new Promise((resolve, reject) => {
    const token = getToken()
    const header = {
      'Content-Type': 'application/json'
    }

    // 如果需要认证，添加 Authorization header
    if (needAuth) {
      if (!token) {
        reject(new Error('未登录，请先登录'))
        return
      }
      header.Authorization = `Bearer ${token}`
    }

    wx.request({
      url: `${API_BASE_URL}${url}`,
      method: method,
      data: method === 'GET' ? {} : data,
      header: header,
      success: (response) => {
        if (response.statusCode === 401) {
          // Token 过期或无效，清除并提示重新登录
          clearToken()
          reject(new Error('登录已过期，请重新登录'))
        } else if (response.statusCode >= 200 && response.statusCode < 300) {
          if (response.data.success) {
            resolve(response.data)
          } else {
            reject(new Error(response.data.error || '请求失败'))
          }
        } else {
          reject(new Error(`请求失败，状态码: ${response.statusCode}`))
        }
      },
      fail: (err) => {
        reject(err)
      }
    })
  })
}

/**
 * API 接口封装
 */
const api = {
  // 用户登录
  login: login,

  // 获取当前用户信息
  getUserInfo: () => {
    return request('/api/user/me', 'GET')
  },

  // 获取当月余额
  getBalance: () => {
    return request('/api/balance', 'GET')
  },

  // 获取所有月份余额
  getBalances: () => {
    return request('/api/balances', 'GET')
  },

  // 添加收支记录
  addRecord: (type, amount, note = '') => {
    return request('/api/record', 'POST', {
      type: type,
      amount: amount,
      note: note
    })
  },

  // 查询记录列表
  getRecords: (monthKey = null) => {
    const url = monthKey ? `/api/records?month_key=${monthKey}` : '/api/records'
    return request(url, 'GET')
  },

  // 健康检查
  healthCheck: () => {
    return request('/api/health', 'GET', {}, false)
  },

  // 更新用户信息
  updateUserInfo: (data) => {
    return request('/api/user/me', 'PUT', data)
  }
}

module.exports = {
  API_BASE_URL,
  getToken,
  clearToken,
  api
}
