import { useMutation } from '@tanstack/react-query';
import api from '../api/client';
import useStore from '../store/useStore';

export function useLogin() {
  const setAuth = useStore((s) => s.setAuth);
  return useMutation({
    mutationFn: async (credentials) => {
      const { data } = await api.post('/auth/login', credentials);
      return data.data;
    },
    onSuccess: (data) => {
      setAuth(data.token, data.user);
    },
  });
}
