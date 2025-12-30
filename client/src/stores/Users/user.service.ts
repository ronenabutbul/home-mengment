import axios from 'axios';
import { IUser, ICommitteeUser } from './user.interface';

const API_URL = '/api';

export class UserService {
  async login(email: string, password: string): Promise<{ token: string; user: IUser }> {
    const response = await axios.post(`${API_URL}/auth/login`, { email, password });
    if (response.data.token) {
      localStorage.setItem('token', response.data.token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${response.data.token}`;
    }
    return response.data;
  }

  async register(
    email: string, 
    password: string, 
    role?: string
  ): Promise<{ token?: string; user?: IUser }> {
    const response = await axios.post(`${API_URL}/auth/register`, { 
      email, 
      password, 
      role
    });
    if (response.data.token) {
      localStorage.setItem('token', response.data.token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${response.data.token}`;
    }
    return response.data;
  }

  async requestOTP(email: string): Promise<void> {
    await axios.post(`${API_URL}/auth/otp/request`, { email });
  }

  async verifyOTP(email: string, code: string): Promise<{ token: string; user: IUser }> {
    const response = await axios.post(`${API_URL}/auth/otp/verify`, { email, code });
    if (response.data.token) {
      localStorage.setItem('token', response.data.token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${response.data.token}`;
    }
    return response.data;
  }

  async changePassword(oldPassword: string, newPassword: string): Promise<void> {
    await axios.post(`${API_URL}/auth/change-password`, { oldPassword, newPassword });
  }

  async updateUser(userId: string, data: { email?: string; language?: string }): Promise<void> {
    await axios.put(`${API_URL}/owners/user/${userId}`, data);
  }

  logout(): void {
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  setToken(token: string): void {
    localStorage.setItem('token', token);
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  }

  async getCurrentUser(): Promise<IUser> {
    const response = await axios.get(`${API_URL}/auth/me`);
    // The API returns { user: {...} } or directly the user object
    return response.data.user || response.data;
  }

  async getCommitteeUsers(): Promise<ICommitteeUser[]> {
    const response = await axios.get(`${API_URL}/committee/users`);
    return response.data;
  }

  async getUserCommittees(): Promise<any[]> {
    const response = await axios.get(`${API_URL}/user/committees`);
    return response.data;
  }

  async setCurrentCommittee(committeeId: string): Promise<void> {
    await axios.patch(`${API_URL}/user/current-committee`, { committeeId });
  }

  async getUserBusinesses(): Promise<any[]> {
    const response = await axios.get(`${API_URL}/user/businesses`);
    return response.data;
  }

  async setCurrentBusiness(businessId: string | null): Promise<void> {
    await axios.patch(`${API_URL}/user/current-business`, { businessId });
  }
}

export const userService = new UserService();

