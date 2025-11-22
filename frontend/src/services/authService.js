import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5002/api';

// Lấy token từ localStorage
const getToken = () => {
  return localStorage.getItem('token');
};

// Set token vào header
const getAuthHeader = () => {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// Auth APIs
export const register = async (userData) => {
  try {
    const response = await axios.post(`${API_URL}/auth/register`, userData);
    if (response.data.success && response.data.token) {
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
    }
    return { success: true, data: response.data };
  } catch (error) {
    return { 
      success: false, 
      error: error.response?.data?.message || error.message 
    };
  }
};

export const login = async (credentials) => {
  try {
    const response = await axios.post(`${API_URL}/auth/login`, credentials);
    if (response.data.success && response.data.token) {
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
    }
    return { success: true, data: response.data };
  } catch (error) {
    return { 
      success: false, 
      error: error.response?.data?.message || error.message 
    };
  }
};

export const logout = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
};

export const getCurrentUser = async () => {
  try {
    const response = await axios.get(`${API_URL}/auth/me`, {
      headers: getAuthHeader()
    });
    return { success: true, data: response.data };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// Giáo viên tạo tài khoản sinh viên
export const createStudent = async (studentData) => {
  try {
    const response = await axios.post(`${API_URL}/auth/create-student`, studentData, {
      headers: getAuthHeader()
    });
    return { success: true, message: response.data.message, data: response.data };
  } catch (error) {
    return { 
      success: false, 
      error: error.response?.data?.message || error.message 
    };
  }
};

// Student APIs (cập nhật với auth header)
export const getAllStudents = async () => {
  try {
    const response = await axios.get(`${API_URL}/students`, {
      headers: getAuthHeader()
    });
    return { success: true, data: response.data };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

export const addStudent = async (studentData) => {
  try {
    const response = await axios.post(`${API_URL}/students`, studentData, {
      headers: getAuthHeader()
    });
    return { success: true, data: response.data };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// Grade APIs (cập nhật với auth header)
export const getGradesByStudentId = async (studentId) => {
  try {
    const response = await axios.get(`${API_URL}/grades/${studentId}`, {
      headers: getAuthHeader()
    });
    return { success: true, data: response.data };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

export const addGrade = async (gradeData) => {
  try {
    const response = await axios.post(`${API_URL}/grades`, gradeData, {
      headers: getAuthHeader()
    });
    return { success: true, data: response.data };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

export const getAllGrades = async () => {
  try {
    const response = await axios.get(`${API_URL}/grades`, {
      headers: getAuthHeader()
    });
    return { success: true, data: response.data };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// Class APIs (Quản lý lớp học)
export const getAllClasses = async () => {
  try {
    const response = await axios.get(`${API_URL}/classes`, {
      headers: getAuthHeader()
    });
    return { success: true, data: response.data.data || response.data };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

export const createClass = async (classData) => {
  try {
    const response = await axios.post(`${API_URL}/classes`, classData, {
      headers: getAuthHeader()
    });
    return { success: true, data: response.data.data, message: response.data.message };
  } catch (error) {
    return { 
      success: false, 
      error: error.response?.data?.message || error.message 
    };
  }
};

export const updateClass = async (classId, classData) => {
  try {
    const response = await axios.put(`${API_URL}/classes/${classId}`, classData, {
      headers: getAuthHeader()
    });
    return { success: true, data: response.data.data, message: response.data.message };
  } catch (error) {
    return { 
      success: false, 
      error: error.response?.data?.message || error.message 
    };
  }
};

export const deleteClass = async (classId) => {
  try {
    const response = await axios.delete(`${API_URL}/classes/${classId}`, {
      headers: getAuthHeader()
    });
    return { success: true, message: response.data.message };
  } catch (error) {
    return { 
      success: false, 
      error: error.response?.data?.message || error.message 
    };
  }
};

// Statistics APIs
export const getOverallStatistics = async () => {
  try {
    const response = await axios.get(`${API_URL}/statistics/overall`, {
      headers: getAuthHeader()
    });
    return { success: true, data: response.data.data };
  } catch (error) {
    return { 
      success: false, 
      error: error.response?.data?.message || error.message 
    };
  }
};

export const getStatisticsByStudent = async () => {
  try {
    const response = await axios.get(`${API_URL}/statistics/by-student`, {
      headers: getAuthHeader()
    });
    return { success: true, data: response.data.data };
  } catch (error) {
    return { 
      success: false, 
      error: error.response?.data?.message || error.message 
    };
  }
};

export const getStatisticsBySubject = async () => {
  try {
    const response = await axios.get(`${API_URL}/statistics/by-subject`, {
      headers: getAuthHeader()
    });
    return { success: true, data: response.data.data };
  } catch (error) {
    return { 
      success: false, 
      error: error.response?.data?.message || error.message 
    };
  }
};

// Blockchain-based statistics
export const getOverallStatisticsBlockchain = async () => {
  try {
    const response = await axios.get(`${API_URL}/statistics/blockchain/overall`, {
      headers: getAuthHeader()
    });
    return { success: true, data: response.data.data };
  } catch (error) {
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

export const getStatisticsByStudentBlockchain = async () => {
  try {
    const response = await axios.get(`${API_URL}/statistics/blockchain/by-student`, {
      headers: getAuthHeader()
    });
    return { success: true, data: response.data.data };
  } catch (error) {
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

export const getStatisticsBySubjectBlockchain = async () => {
  try {
    const response = await axios.get(`${API_URL}/statistics/blockchain/by-subject`, {
      headers: getAuthHeader()
    });
    return { success: true, data: response.data.data };
  } catch (error) {
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

export const getStudentStatistics = async (studentId) => {
  try {
    const response = await axios.get(`${API_URL}/statistics/student/${studentId}`, {
      headers: getAuthHeader()
    });
    return { success: true, data: response.data.data };
  } catch (error) {
    return { 
      success: false, 
      error: error.response?.data?.message || error.message 
    };
  }
};

export const getStudentStatisticsBlockchain = async (studentId) => {
  try {
    const response = await axios.get(`${API_URL}/statistics/blockchain/student/${studentId}`, {
      headers: getAuthHeader()
    });
    return { success: true, data: response.data.data };
  } catch (error) {
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

export const getStudentStatisticsFromCache = async (studentId, filters = {}) => {
  try {
    const params = new URLSearchParams();
    if (filters.academicYear) params.append('academicYear', filters.academicYear);
    if (filters.semester) params.append('semester', filters.semester);
    const url = `${API_URL}/blockchain-cache/student/${studentId}${params.toString() ? `?${params.toString()}` : ''}`;
    const response = await axios.get(url, { headers: getAuthHeader() });
    return { success: true, data: response.data.data };
  } catch (error) {
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

// Blockchain cache APIs (lite persistence)
export const snapshotBlockchainCache = async () => {
  try {
    const response = await axios.post(`${API_URL}/blockchain-cache/snapshot`, {}, { headers: getAuthHeader() });
    return { success: true, data: response.data };
  } catch (error) {
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

export const getBlockchainCacheGrades = async () => {
  try {
    const response = await axios.get(`${API_URL}/blockchain-cache/grades`, { headers: getAuthHeader() });
    return { success: true, data: response.data.data };
  } catch (error) {
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

export const getBlockchainCacheStats = async (filters = {}) => {
  try {
    const params = new URLSearchParams();
    if (filters.academicYear) params.append('academicYear', filters.academicYear);
    if (filters.semester) params.append('semester', filters.semester);
    const url = `${API_URL}/blockchain-cache/stats${params.toString() ? `?${params.toString()}` : ''}`;
    const response = await axios.get(url, { headers: getAuthHeader() });
    return { success: true, data: response.data.data };
  } catch (error) {
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

export const getBlockchainCacheRanking = async (filters = {}) => {
  try {
    const params = new URLSearchParams();
    if (filters.academicYear) params.append('academicYear', filters.academicYear);
    if (filters.semester) params.append('semester', filters.semester);
    if (filters.className) params.append('className', filters.className);
    const url = `${API_URL}/blockchain-cache/ranking${params.toString() ? `?${params.toString()}` : ''}`;
    const response = await axios.get(url, { headers: getAuthHeader() });
    return { success: true, data: response.data.data };
  } catch (error) {
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

export const createBlockchainCacheGrade = async (payload) => {
  try {
    const response = await axios.post(`${API_URL}/blockchain-cache/grades`, payload, { headers: getAuthHeader() });
    return { success: true, data: response.data.data };
  } catch (error) {
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

export const updateBlockchainCacheGrade = async (id, payload) => {
  try {
    const response = await axios.put(`${API_URL}/blockchain-cache/grades/${id}`, payload, { headers: getAuthHeader() });
    return { success: true, data: response.data.data };
  } catch (error) {
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

export const deleteBlockchainCacheGrade = async (id) => {
  try {
    const response = await axios.delete(`${API_URL}/blockchain-cache/grades/${id}`, { headers: getAuthHeader() });
    return { success: true, data: response.data };
  } catch (error) {
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

export const clearBlockchainCache = async () => {
  try {
    const response = await axios.delete(`${API_URL}/blockchain-cache/clear`, { headers: getAuthHeader() });
    return { success: true, data: response.data };
  } catch (error) {
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

// Subject APIs (Quản lý môn học)
export const getAllSubjects = async () => {
  try {
    const response = await axios.get(`${API_URL}/subjects`, { headers: getAuthHeader() });
    return { success: true, data: response.data.data };
  } catch (error) {
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

export const getSubject = async (subjectCode) => {
  try {
    const response = await axios.get(`${API_URL}/subjects/${subjectCode}`, { headers: getAuthHeader() });
    return { success: true, data: response.data.data };
  } catch (error) {
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

export const createSubject = async (subjectData) => {
  try {
    const response = await axios.post(`${API_URL}/subjects`, subjectData, { headers: getAuthHeader() });
    return { success: true, data: response.data.data };
  } catch (error) {
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

export const updateSubject = async (subjectCode, subjectData) => {
  try {
    const response = await axios.put(`${API_URL}/subjects/${subjectCode}`, subjectData, { headers: getAuthHeader() });
    return { success: true, data: response.data.data };
  } catch (error) {
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

export const deleteSubject = async (subjectCode) => {
  try {
    const response = await axios.delete(`${API_URL}/subjects/${subjectCode}`, { headers: getAuthHeader() });
    return { success: true, message: response.data.message };
  } catch (error) {
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

// Class Advanced APIs (Quản lý lớp nâng cao)
export const getStudentsByClass = async (className) => {
  try {
    const response = await axios.get(`${API_URL}/classes/${className}/students`, { headers: getAuthHeader() });
    return { success: true, data: response.data.data, count: response.data.count };
  } catch (error) {
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

export const assignStudentToClass = async (className, studentId) => {
  try {
    const response = await axios.post(`${API_URL}/classes/${className}/assign-student`, { studentId }, { headers: getAuthHeader() });
    return { success: true, data: response.data.data, message: response.data.message };
  } catch (error) {
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

export const getClassStatistics = async (className) => {
  try {
    const response = await axios.get(`${API_URL}/classes/${className}/statistics`, { headers: getAuthHeader() });
    return { success: true, data: response.data.data };
  } catch (error) {
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

// Appeal APIs (Phúc khảo điểm)
export const createAppeal = async (appealData) => {
  try {
    const response = await axios.post(`${API_URL}/appeals`, appealData, { headers: getAuthHeader() });
    return { success: true, data: response.data.data, message: response.data.message };
  } catch (error) {
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

export const getAllAppeals = async (status) => {
  try {
    const url = status ? `${API_URL}/appeals?status=${status}` : `${API_URL}/appeals`;
    const response = await axios.get(url, { headers: getAuthHeader() });
    return { success: true, data: response.data.data };
  } catch (error) {
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

export const getAppeal = async (appealId) => {
  try {
    const response = await axios.get(`${API_URL}/appeals/${appealId}`, { headers: getAuthHeader() });
    return { success: true, data: response.data.data };
  } catch (error) {
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

export const approveAppeal = async (appealId, appealScore, reviewNote) => {
  try {
    const response = await axios.put(
      `${API_URL}/appeals/${appealId}/approve`, 
      { appealScore, reviewNote }, 
      { headers: getAuthHeader() }
    );
    return { success: true, data: response.data.data, message: response.data.message };
  } catch (error) {
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

export const rejectAppeal = async (appealId, reviewNote) => {
  try {
    const response = await axios.put(
      `${API_URL}/appeals/${appealId}/reject`, 
      { reviewNote }, 
      { headers: getAuthHeader() }
    );
    return { success: true, data: response.data.data, message: response.data.message };
  } catch (error) {
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

export const updateAppealBlockchain = async (appealId, txHash) => {
  try {
    const response = await axios.put(
      `${API_URL}/appeals/${appealId}/blockchain`, 
      { txHash }, 
      { headers: getAuthHeader() }
    );
    return { success: true, data: response.data.data, message: response.data.message };
  } catch (error) {
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

export const deleteAppeal = async (appealId) => {
  try {
    const response = await axios.delete(`${API_URL}/appeals/${appealId}`, { headers: getAuthHeader() });
    return { success: true, message: response.data.message };
  } catch (error) {
    return { success: false, error: error.response?.data?.message || error.message };
  }
};

// Grade APIs
export const createGrade = async (gradeData) => {
  try {
    const response = await axios.post(`${API_URL}/grades`, gradeData, { headers: getAuthHeader() });
    return { success: true, data: response.data.data };
  } catch (error) {
    return { success: false, error: error.response?.data?.message || error.message };
  }
};
