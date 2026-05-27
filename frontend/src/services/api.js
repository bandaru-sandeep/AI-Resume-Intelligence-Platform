import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request Interceptor: Inject JWT token if present in storage
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Handle auth failures (token expired/invalid)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && (error.response.status === 401 || error.response.status === 403)) {
      console.warn('Session expired or unauthorized. Logging out...');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // If we are not on the login/register pages, redirect to login
      if (!window.location.pathname.includes('/login') && !window.location.pathname.includes('/register')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const authService = {
  signup: async (name, email, password) => {
    const res = await api.post('/auth/signup', { name, email, password });
    if (res.data.token) {
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
    }
    return res.data;
  },
  login: async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    if (res.data.token) {
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
    }
    return res.data;
  },
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
  },
  getCurrentUser: () => {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  },
  fetchMe: async () => {
    const res = await api.get('/auth/me');
    return res.data;
  }
};

export const resumeService = {
  uploadResume: async (formData) => {
    const res = await api.post('/resumes/upload-resume', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return res.data;
  },
  getLatest: async () => {
    const res = await api.get('/resumes/latest');
    return res.data;
  }
};

export const jobService = {
  getJobs: async () => {
    const res = await api.get('/jobs');
    return res.data;
  },
  createJob: async (jobData) => {
    const res = await api.post('/jobs', jobData);
    return res.data;
  },
  matchResume: async (matchData) => {
    const res = await api.post('/jobs/match', matchData);
    return res.data;
  },
  getHistory: async () => {
    const res = await api.get('/jobs/history');
    return res.data;
  }
};

export const ragService = {
  chat: async (chatData) => {
    const res = await api.post('/rag/chat', chatData);
    return res.data;
  }
};

export const interviewService = {
  generateQuestions: async (interviewData) => {
    const res = await api.post('/interviews/generate', interviewData);
    return res.data;
  },
  submitEvaluation: async (evalData) => {
    const res = await api.post('/interviews/evaluate', evalData);
    return res.data;
  },
  getHistory: async () => {
    const res = await api.get('/interviews/history');
    return res.data;
  }
};

export const dashboardService = {
  getStats: async () => {
    const res = await api.get('/dashboard/stats');
    return res.data;
  }
};

export default api;
