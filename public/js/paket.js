document.addEventListener('DOMContentLoaded', () => {
  const toastEl = document.getElementById('paketToast');
  let toastTimer = null;

  const showToast = (message, type = 'info') => {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.remove('is-error', 'is-success');
    if (type === 'error') toastEl.classList.add('is-error');
    if (type === 'success') toastEl.classList.add('is-success');
    toastEl.classList.add('is-show');

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-show');
    }, 3000);
  };

  const formatRupiah = (value) => {
    const num = Number(value);
    if (!Number.isFinite(num) || num < 0) return '-';
    return `Rp ${num.toLocaleString('id-ID')}`;
  };

  // 1. Halaman Daftar Paket (paket-list.ejs)
  const tableBody = document.getElementById('paketTableBody');
  const searchInput = document.getElementById('paketSearch');
  const statusFilter = document.getElementById('paketStatusFilter');
  const countShown = document.getElementById('paketCountShown');
  const countTotal = document.getElementById('paketCountTotal');
  const emptyFilterRow = document.getElementById('paketEmptyFilter');

  const deleteModal = document.getElementById('paketDeleteModal');
  const deleteInfoText = document.getElementById('paketDeleteInfo');
  const confirmDeleteBtn = document.getElementById('btnConfirmDeletePaket');
  let pendingDeleteForm = null;

  const detailModal = document.getElementById('paketDetailModal');
  const detailNama = document.getElementById('detailNamaPaket');
  const detailDurasi = document.getElementById('detailDurasi');
  const detailHarga = document.getElementById('detailHarga');
  const detailStatus = document.getElementById('detailStatusPaket');
  const detailDeskripsi = document.getElementById('detailDeskripsi');

  const openModal = (modalEl) => {
    if (!modalEl) return;
    modalEl.classList.add('is-open');
    modalEl.setAttribute('aria-hidden', 'false');
  };

  const closeModal = (modalEl) => {
    if (!modalEl) return;
    modalEl.classList.remove('is-open');
    modalEl.setAttribute('aria-hidden', 'true');
  };

  const closeAllModals = () => {
    closeModal(deleteModal);
    closeModal(detailModal);
    pendingDeleteForm = null;
  };

  document.querySelectorAll('.paket-modal-overlay').forEach((overlay) => {
    overlay.addEventListener('click', (event) => {
      if (event.target === overlay || event.target.closest('[data-modal-close]')) {
        closeAllModals();
      }
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeAllModals();
    }
  });

  if (tableBody) {
    tableBody.addEventListener('click', (event) => {
      const detailBtn = event.target.closest('.js-btn-detail');
      if (detailBtn) {
        const row = detailBtn.closest('tr[data-paket-row]');
        if (!row) return;

        if (detailNama) detailNama.textContent = row.dataset.nama || '-';
        if (detailDurasi) detailDurasi.textContent = row.dataset.durasi ? `${row.dataset.durasi} hari` : '-';
        if (detailHarga) detailHarga.textContent = row.dataset.harga || '-';
        if (detailStatus) detailStatus.textContent = row.dataset.status || '-';
        if (detailDeskripsi) detailDeskripsi.textContent = row.dataset.deskripsi || '-';

        openModal(detailModal);
        return;
      }

      const deleteBtn = event.target.closest('.js-btn-delete');
      if (deleteBtn) {
        event.preventDefault();
        const form = deleteBtn.closest('form');
        const row = deleteBtn.closest('tr[data-paket-row]');
        if (!form) return;

        pendingDeleteForm = form;
        const namaPaket = row?.dataset.nama || 'paket ini';
        if (deleteInfoText) {
          deleteInfoText.textContent = `Hapus paket "${namaPaket}"? Data yang dihapus tidak bisa dikembalikan.`;
        }
        openModal(deleteModal);
      }
    });
  }

  if (confirmDeleteBtn) {
    confirmDeleteBtn.addEventListener('click', () => {
      if (!pendingDeleteForm) return;
      const formToSubmit = pendingDeleteForm;
      closeAllModals();
      formToSubmit.submit();
    });
  }

  const applyPaketFilter = () => {
    if (!tableBody) return;
    const rows = Array.from(tableBody.querySelectorAll('tr[data-paket-row]'));
    const keyword = (searchInput?.value || '').trim().toLowerCase();
    const selectedStatus = statusFilter?.value || 'Semua';
    let visibleCount = 0;

    rows.forEach((row) => {
      const searchable = [
        row.dataset.nama || '',
        row.dataset.deskripsi || '',
        row.dataset.durasi || '',
        row.dataset.harga || '',
      ]
        .join(' ')
        .toLowerCase();

      const rowStatus = row.dataset.status || '';
      const matchKeyword = searchable.includes(keyword);
      const matchStatus = selectedStatus === 'Semua' || rowStatus === selectedStatus;
      const shouldShow = matchKeyword && matchStatus;

      row.style.display = shouldShow ? '' : 'none';
      if (shouldShow) {
        visibleCount += 1;
        const numCell = row.querySelector('.js-row-number');
        if (numCell) numCell.textContent = String(visibleCount);
      }
    });

    if (countShown) countShown.textContent = String(visibleCount);
    if (countTotal) countTotal.textContent = String(rows.length);

    if (emptyFilterRow) {
      if (rows.length > 0 && visibleCount === 0) {
        emptyFilterRow.classList.add('is-visible');
      } else {
        emptyFilterRow.classList.remove('is-visible');
      }
    }
  };

  if (searchInput) searchInput.addEventListener('input', applyPaketFilter);
  if (statusFilter) statusFilter.addEventListener('change', applyPaketFilter);
  applyPaketFilter();

  // 2. Halaman Form Paket (paket-form.ejs)
  const paketForm = document.getElementById('paketForm');
  if (paketForm) {
    const fields = {
      nama_paket: document.getElementById('nama_paket'),
      durasi_hari: document.getElementById('durasi_hari'),
      harga: document.getElementById('harga'),
      status: document.getElementById('status'),
      deskripsi: document.getElementById('deskripsi'),
    };

    const errorEls = {
      nama_paket: document.getElementById('err_nama_paket'),
      durasi_hari: document.getElementById('err_durasi_hari'),
      harga: document.getElementById('err_harga'),
      status: document.getElementById('err_status'),
      deskripsi: document.getElementById('err_deskripsi'),
    };

    const charCountEl = document.getElementById('deskripsiCharCount');

    const previewEls = {
      nama: document.getElementById('previewNamaPaket'),
      durasi: document.getElementById('previewDurasi'),
      harga: document.getElementById('previewHarga'),
      status: document.getElementById('previewStatusPaket'),
      deskripsi: document.getElementById('previewDeskripsi'),
    };

    const validators = {
      nama_paket: (val) => {
        const trimmed = val.trim();
        if (!trimmed) {
          return { valid: false, message: 'Nama paket wajib diisi.' };
        }
        return {
          valid: /^[a-zA-Z0-9\s/&.,()-]{3,60}$/.test(trimmed),
          message: 'Gunakan 3–60 karakter (huruf, angka, spasi, atau / & . , -).',
        };
      },
      durasi_hari: (val) => ({
        valid: /^[1-9]\d{0,3}$/.test(val.trim()),
        message: 'Durasi harus bilangan bulat positif (minimal 1 hari).',
      }),
      harga: (val) => ({
        valid: /^\d+(\.\d{1,2})?$/.test(val.trim()) && Number(val) >= 0,
        message: 'Masukkan harga berupa angka valid (minimal 0).',
      }),
      status: (val) => ({
        valid: /^(Aktif|Nonaktif)$/.test(val.trim()),
        message: 'Pilih status paket yang valid.',
      }),
      deskripsi: (val) => ({
        valid: val.length <= 300,
        message: 'Deskripsi maksimal 300 karakter.',
      }),
    };

    const validateField = (key) => {
      const inputEl = fields[key];
      const errEl = errorEls[key];
      if (!inputEl || !errEl) return true;

      const { valid, message } = validators[key](inputEl.value || '');
      inputEl.classList.remove('is-valid', 'is-invalid');

      if (key === 'deskripsi' && !inputEl.value.trim()) {
        errEl.textContent = '';
        return true;
      }

      if (valid) {
        inputEl.classList.add('is-valid');
        errEl.textContent = '';
      } else {
        inputEl.classList.add('is-invalid');
        errEl.textContent = message;
      }
      return valid;
    };

    const updateLivePreview = () => {
      if (previewEls.nama && fields.nama_paket) {
        previewEls.nama.textContent = fields.nama_paket.value.trim() || '-';
      }

      if (previewEls.durasi && fields.durasi_hari) {
        const d = fields.durasi_hari.value.trim();
        previewEls.durasi.textContent = d ? `${d} hari` : '-';
      }

      if (previewEls.harga && fields.harga) {
        const h = fields.harga.value.trim();
        previewEls.harga.textContent = h !== '' ? formatRupiah(h) : '-';
      }

      if (previewEls.status && fields.status) {
        previewEls.status.textContent = fields.status.value || '-';
      }

      if (previewEls.deskripsi && fields.deskripsi) {
        previewEls.deskripsi.textContent = fields.deskripsi.value.trim() || '-';
      }

      if (charCountEl && fields.deskripsi) {
        charCountEl.textContent = `${fields.deskripsi.value.length} / 300 karakter`;
      }
    };

    Object.keys(fields).forEach((key) => {
      const el = fields[key];
      if (!el) return;
      const eventName = el.tagName === 'SELECT' ? 'change' : 'input';
      el.addEventListener(eventName, () => {
        validateField(key);
        updateLivePreview();
      });
    });

    paketForm.addEventListener('submit', (event) => {
      let allValid = true;
      let firstInvalidEl = null;

      Object.keys(fields).forEach((key) => {
        const ok = validateField(key);
        if (!ok) {
          allValid = false;
          if (!firstInvalidEl) firstInvalidEl = fields[key];
        }
      });

      if (!allValid) {
        event.preventDefault();
        showToast('Periksa kembali kolom yang masih bertanda merah.', 'error');
        if (firstInvalidEl) firstInvalidEl.focus();
      }
    });

    updateLivePreview();
  }
});