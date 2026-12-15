import { NotesApiService } from './api.js';

const { createApp, ref, computed, onMounted, nextTick, watch } = Vue;

createApp({
  setup() {
    const notes = ref([]);
    const isLoading = ref(true);
    const isSubmitting = ref(false);
    const errorMessage = ref('');

    // UI State
    const activeCategory = ref('all');
    const searchQuery = ref('');
    const sortBy = ref('updated'); // 'updated' | 'title'
    const sortOrder = ref('desc'); // 'asc' | 'desc'
    const viewMode = ref('grid');  // 'grid' | 'list'
    const mobileMenuOpen = ref(false);

    // Modals & Toast State
    const formModal = ref({
      open: false,
      isEdit: false,
      editId: null,
      data: { title: '', category: 'documents', content: '' }
    });

    const previewModal = ref({
      open: false,
      note: null
    });

    const deleteModal = ref({
      open: false,
      note: null
    });

    const toast = ref({
      visible: false,
      title: '',
      subtitle: '',
      variant: 'success' // 'success' | 'error'
    });
    let toastTimer = null;

    const navItems = [
      { id: 'all', label: 'All Files', icon: 'layout-dashboard' },
      { id: 'documents', label: 'Documents', icon: 'file-text' },
      { id: 'notes', label: 'Quick Notes', icon: 'sticky-note' },
      { id: 'snippets', label: 'Code Snippets', icon: 'code-2' }
    ];

    const selectableCategories = [
      { id: 'documents', label: 'Doc', ext: 'MD' },
      { id: 'notes', label: 'Note', ext: 'TXT' },
      { id: 'snippets', label: 'Code', ext: 'JS' }
    ];

    const refreshIcons = () => {
      nextTick(() => {
        if (window.lucide) {
          window.lucide.createIcons();
        }
      });
    };

    const showToast = (title, subtitle, variant = 'success') => {
      toast.value = { visible: true, title, subtitle, variant };
      refreshIcons();
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        toast.value.visible = false;
      }, 3500);
    };

    const loadNotes = async () => {
      isLoading.value = true;
      errorMessage.value = '';
      try {
        notes.value = await NotesApiService.getAll();
      } catch (err) {
        errorMessage.value = err.message || 'Unable to connect to the Notes API.';
        showToast('Connection Error', errorMessage.value, 'error');
      } finally {
        isLoading.value = false;
        refreshIcons();
      }
    };

    onMounted(loadNotes);
    watch([viewMode, activeCategory, searchQuery], refreshIcons);

    const currentCategoryLabel = computed(() => {
      const found = navItems.find((item) => item.id === activeCategory.value);
      return found ? found.label : 'Documents';
    });

    const getCategoryCount = (catId) => {
      if (catId === 'all') return notes.value.length;
      return notes.value.filter((n) => n.category === catId).length;
    };

    const filteredNotes = computed(() => {
      let result = [...notes.value];

      if (activeCategory.value !== 'all') {
        result = result.filter((n) => n.category === activeCategory.value);
      }

      if (searchQuery.value.trim()) {
        const q = searchQuery.value.toLowerCase();
        result = result.filter(
          (n) =>
            n.title.toLowerCase().includes(q) ||
            n.content.toLowerCase().includes(q)
        );
      }

      result.sort((a, b) => {
        if (sortBy.value === 'title') {
          return sortOrder.value === 'asc'
            ? a.title.localeCompare(b.title)
            : b.title.localeCompare(a.title);
        }
        const dateA = new Date(a.updatedAt).getTime();
        const dateB = new Date(b.updatedAt).getTime();
        return sortOrder.value === 'asc' ? dateA - dateB : dateB - dateA;
      });

      return result;
    });

    const totalStorageSize = computed(() => {
      const totalBytes = filteredNotes.value.reduce((acc, note) => {
        return acc + new Blob([note.content || '']).size;
      }, 0);
      if (totalBytes < 1024) return `${totalBytes} B`;
      return `${(totalBytes / 1024).toFixed(1)} KB`;
    });

    const getBadgeStyle = (category) => {
      switch (category) {
        case 'notes':
          return { ext: 'TXT', bg: 'bg-amber-50', text: 'text-amber-600' };
        case 'snippets':
          return { ext: 'JS', bg: 'bg-purple-50', text: 'text-purple-600' };
        default:
          return {
            ext: 'MD',
            bg: 'bg-[var(--color-primary-subtle)]',
            text: 'text-[var(--color-primary)]'
          };
      }
    };

    const formatByteSize = (text) => {
      const bytes = new Blob([text || '']).size;
      if (bytes < 1024) return `${bytes} B`;
      return `${(bytes / 1024).toFixed(1)} KB`;
    };

    const formatDate = (isoString) => {
      const d = new Date(isoString);
      const time = d
        .toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true
        })
        .toLowerCase();
      const day = d.getDate();
      const month = d.toLocaleString('en-US', { month: 'short' });
      return `${time}, ${day} ${month}`;
    };

    const selectCategory = (catId) => {
      activeCategory.value = catId;
      mobileMenuOpen.value = false;
    };

    const toggleSort = () => {
      if (sortBy.value === 'updated') {
        sortBy.value = 'title';
        sortOrder.value = 'asc';
      } else {
        sortBy.value = 'updated';
        sortOrder.value = 'desc';
      }
      refreshIcons();
    };

    const openCreateModal = () => {
      formModal.value = {
        open: true,
        isEdit: false,
        editId: null,
        data: {
          title: '',
          category: activeCategory.value === 'all' ? 'documents' : activeCategory.value,
          content: ''
        }
      };
      refreshIcons();
    };

    const openEditModal = (note) => {
      formModal.value = {
        open: true,
        isEdit: true,
        editId: note.id,
        data: {
          title: note.title,
          category: note.category || 'documents',
          content: note.content
        }
      };
      refreshIcons();
    };

    const closeFormModal = () => {
      formModal.value.open = false;
    };

    const openPreviewModal = (note) => {
      previewModal.value = { open: true, note };
      refreshIcons();
    };

    const saveNote = async () => {
      if (!formModal.value.data.title.trim() || !formModal.value.data.content.trim()) {
        showToast('Validation Error', 'Title and content are required.', 'error');
        return;
      }

      isSubmitting.value = true;
      try {
        if (formModal.value.isEdit) {
          const updated = await NotesApiService.update(
            formModal.value.editId,
            formModal.value.data
          );
          const idx = notes.value.findIndex((n) => n.id === formModal.value.editId);
          if (idx !== -1 && updated) notes.value[idx] = updated;
          showToast(updated.title, 'Updated successfully');
        } else {
          const created = await NotesApiService.create(formModal.value.data);
          notes.value.unshift(created);
          showToast(created.title, 'Saved to SQLite database');
        }
        closeFormModal();
      } catch (err) {
        showToast('Save Failed', err.message || 'Could not save note.', 'error');
      } finally {
        isSubmitting.value = false;
        refreshIcons();
      }
    };

    const confirmDelete = (note) => {
      deleteModal.value = { open: true, note };
      refreshIcons();
    };

    const executeDelete = async () => {
      if (!deleteModal.value.note) return;
      const target = deleteModal.value.note;
      try {
        await NotesApiService.remove(target.id);
        notes.value = notes.value.filter((n) => n.id !== target.id);
        showToast(target.title, 'Deleted permanently');
      } catch (err) {
        showToast('Delete Failed', err.message || 'Could not delete note.', 'error');
      } finally {
        deleteModal.value = { open: false, note: null };
        refreshIcons();
      }
    };

    return {
      notes,
      isLoading,
      isSubmitting,
      errorMessage,
      activeCategory,
      searchQuery,
      sortBy,
      sortOrder,
      viewMode,
      mobileMenuOpen,
      navItems,
      selectableCategories,
      currentCategoryLabel,
      filteredNotes,
      totalStorageSize,
      formModal,
      previewModal,
      deleteModal,
      toast,
      loadNotes,
      getCategoryCount,
      getBadgeStyle,
      formatByteSize,
      formatDate,
      selectCategory,
      toggleSort,
      openCreateModal,
      openEditModal,
      closeFormModal,
      openPreviewModal,
      saveNote,
      confirmDelete,
      executeDelete
    };
  }
}).mount('#app');
