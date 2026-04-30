import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
console.log('🚀 API Base URL:', API_URL)

const api = axios.create({
  baseURL: API_URL,
})

// Interceptor to add token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('evara-token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export default api
