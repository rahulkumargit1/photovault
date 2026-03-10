import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useStore = create(
  persist(
    (set) => ({
      // Auth
      token: null,
      user: null,
      setAuth: (token, user) => set({ token, user }),
      logout: () => set({ token: null, user: null }),

      // Sidebar
      sidebarOpen: false,
      toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
      closeSidebar: () => set({ sidebarOpen: false }),

      // Selected photos (multi-select mode)
      selectedPhotos: [],
      selectMode: false,
      toggleSelectMode: () => set((s) => ({ selectMode: !s.selectMode, selectedPhotos: [] })),
      togglePhotoSelection: (id) =>
        set((s) => ({
          selectedPhotos: s.selectedPhotos.includes(id)
            ? s.selectedPhotos.filter((p) => p !== id)
            : [...s.selectedPhotos, id],
        })),
      clearSelection: () => set({ selectedPhotos: [], selectMode: false }),

      // Upload
      uploadProgress: {},
      setUploadProgress: (filename, progress) =>
        set((s) => ({
          uploadProgress: { ...s.uploadProgress, [filename]: progress },
        })),
      clearUploadProgress: () => set({ uploadProgress: {} }),

      // Photo Viewer (Fullscreen lightbox)
      viewerPhoto: null,
      openViewer: (photo) => set({ viewerPhoto: photo }),
      closeViewer: () => set({ viewerPhoto: null }),

      // Toast notifications
      toasts: [],
      addToast: (message, type = 'info') => {
        const id = Date.now();
        set((s) => ({ toasts: [...s.toasts, { id, message, type }] }));
        setTimeout(() => {
          set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
        }, 4000);
      },
    }),
    {
      name: 'photovault-storage',
      partialize: (state) => ({ token: state.token, user: state.user }),
    }
  )
);

export default useStore;
