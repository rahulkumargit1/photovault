
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api/client';

export function useAlbums() {
  return useQuery({
    queryKey: ['albums'],
    queryFn: async () => {
      const { data } = await api.get('/albums');
      return data.data;
    },
  });
}

export function useAlbum(id) {
  return useQuery({
    queryKey: ['album', id],
    queryFn: async () => {
      const { data } = await api.get(`/albums/${id}`);
      return data.data;
    },
    enabled: !!id,
  });
}

export function useCreateAlbum() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (albumData) => {
      const { data } = await api.post('/albums', albumData);
      return data.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['albums'] }),
  });
}

export function useUpdateAlbum() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }) => {
      const { data } = await api.patch(`/albums/${id}`, updates);
      return data.data;
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['album', vars.id] });
      queryClient.invalidateQueries({ queryKey: ['albums'] });
    },
  });
}

export function useDeleteAlbum() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id) => {
      const { data } = await api.delete(`/albums/${id}`);
      return data.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['albums'] }),
  });
}

export function useAddPhotosToAlbum() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ albumId, photoIds }) => {
      const { data } = await api.post(`/albums/${albumId}/photos`, { photo_ids: photoIds });
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['albums'] });
      queryClient.invalidateQueries({ queryKey: ['photos'] });
    },
  });
}
