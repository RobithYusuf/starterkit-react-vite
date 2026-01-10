import type { DataProvider } from '@refinedev/core';
import axios from 'axios';

// Using DummyJSON public API - https://dummyjson.com/docs
const API_URL = 'https://dummyjson.com';

export const axiosInstance = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Map our resources to DummyJSON endpoints
const resourceMap: Record<string, string> = {
  users: 'users',
  roles: 'users', // DummyJSON doesn't have roles, we'll simulate
  products: 'products',
  posts: 'posts',
  comments: 'comments',
};

export const dataProvider: DataProvider = {
  getList: async ({ resource, pagination, filters, sorters }) => {
    const { current = 1, pageSize = 10 } = pagination ?? {};
    const skip = (current - 1) * pageSize;
    
    const endpoint = resourceMap[resource] || resource;
    
    // Handle search filter
    let url = `/${endpoint}`;
    const searchFilter = filters?.find(f => 'field' in f && f.field === 'search');
    if (searchFilter && 'value' in searchFilter && searchFilter.value) {
      url = `/${endpoint}/search?q=${searchFilter.value}&limit=${pageSize}&skip=${skip}`;
    } else {
      url = `/${endpoint}?limit=${pageSize}&skip=${skip}`;
    }

    // Handle sorting
    if (sorters && sorters.length > 0) {
      url += `&sortBy=${sorters[0].field}&order=${sorters[0].order}`;
    }

    const { data } = await axiosInstance.get(url);

    // DummyJSON returns { users: [], total: N } or { products: [], total: N }
    const items = data[endpoint] || data.users || data.products || data.posts || [];
    
    // Transform users to include role field
    const transformedItems = items.map((item: Record<string, unknown>) => ({
      ...item,
      uuid: item.id,
      role: item.role || 'user',
    }));

    return {
      data: transformedItems,
      total: data.total || items.length,
    };
  },

  getOne: async ({ resource, id }) => {
    const endpoint = resourceMap[resource] || resource;
    const { data } = await axiosInstance.get(`/${endpoint}/${id}`);
    
    return { 
      data: {
        ...data,
        uuid: data.id,
        role: data.role || 'user',
      }
    };
  },

  create: async ({ resource, variables }) => {
    const endpoint = resourceMap[resource] || resource;
    const { data } = await axiosInstance.post(`/${endpoint}/add`, variables);
    return { data };
  },

  update: async ({ resource, id, variables }) => {
    const endpoint = resourceMap[resource] || resource;
    const { data } = await axiosInstance.put(`/${endpoint}/${id}`, variables);
    return { data };
  },

  deleteOne: async ({ resource, id }) => {
    const endpoint = resourceMap[resource] || resource;
    const { data } = await axiosInstance.delete(`/${endpoint}/${id}`);
    return { data };
  },

  getApiUrl: () => API_URL,

  getMany: async ({ resource, ids }) => {
    const endpoint = resourceMap[resource] || resource;
    const promises = ids.map((id) => axiosInstance.get(`/${endpoint}/${id}`));
    const responses = await Promise.all(promises);
    return { data: responses.map((r) => r.data) };
  },

  deleteMany: async ({ resource, ids }) => {
    const endpoint = resourceMap[resource] || resource;
    const promises = ids.map((id) => axiosInstance.delete(`/${endpoint}/${id}`));
    const responses = await Promise.all(promises);
    return { data: responses.map((r) => r.data) };
  },

  updateMany: async ({ resource, ids, variables }) => {
    const endpoint = resourceMap[resource] || resource;
    const promises = ids.map((id) => axiosInstance.put(`/${endpoint}/${id}`, variables));
    const responses = await Promise.all(promises);
    return { data: responses.map((r) => r.data) };
  },

  createMany: async ({ resource, variables }) => {
    const endpoint = resourceMap[resource] || resource;
    const promises = variables.map((vars) => axiosInstance.post(`/${endpoint}/add`, vars));
    const responses = await Promise.all(promises);
    return { data: responses.map((r) => r.data) };
  },

  custom: async ({ url, method, payload }) => {
    const { data } = await axiosInstance({
      url,
      method,
      data: payload,
    });
    return { data };
  },
};

export const authAxiosInstance = axiosInstance;
export const getCsrfCookie = async () => {};
