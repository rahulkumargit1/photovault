import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api/client';

export function usePhotos(params = {}) {
  return useQuery({
    queryKey: ['photos', params],
    queryFn: async () => {
      const { data } = await api.get('/photos', { params });
      return data.data;
    },
  });
}

export function usePhoto(id) {
  return useQuery({
    queryKey: ['photo', id],
    queryFn: async () => {
      const { data } = await api.get(`/photos/${id}`);
      return data.data;
    },
    enabled: !!id,
  });
}

export function useSearchPhotos(query) {
  return useQuery({
    queryKey: ['photos', 'search', query],
    queryFn: async () => {
      const { data } = await api.get('/photos/search', { params: { q: query } });
      return data.data;
    },
    enabled: !!query && query.length >= 2,
  });
}

export function useSimilarPhotos(id) {
  return useQuery({
    queryKey: ['photos', 'similar', id],
    queryFn: async () => {
      const { data } = await api.get(`/photos/${id}/similar`);
      return data.data;
    },
    enabled: !!id,
  });
}

export function useUploadPhotos() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ files, albumId, onProgress }) => {
      const formData = new FormData();
      files.forEach((file) => formData.append('photos', file));
      if (albumId) formData.append('album_id', albumId);

      const { data } = await api.post('/photos/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 300000,
        onUploadProgress: (e) => {
          if (onProgress) onProgress(Math.round((e.loaded * 100) / e.total));
        },
      });
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['photos'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
    },
  });
}

export function useUpdatePhoto() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }) => {
      const { data } = await api.patch(`/photos/${id}`, updates);
      return data.data;
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['photo', vars.id] });
      queryClient.invalidateQueries({ queryKey: ['photos'] });
    },
  });
}

export function useDeletePhoto() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id) => {
      const { data } = await api.delete(`/photos/${id}`);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['photos'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
    },
  });
}

export function useDashboardStats() {
  return useQuery({
    queryKey: ['stats', 'dashboard'],
    queryFn: async () => {
      const { data } = await api.get('/stats/dashboard');
      return data.data;
    },
  });
}
