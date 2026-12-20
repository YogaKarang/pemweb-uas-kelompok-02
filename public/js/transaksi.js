(() => {
  'use strict';

  const TOAST_DURATION_MS = 3200;
  let toastTimer = null;

  /**
   * 1. Toast Notification (menggantikan alert() bawaan browser)
   */
  function showToast(message, isError = false) {
    const toast = document.getElementById('trxToast');
    const toastMsg = document.getElementById('trxToastMessage');

    if (!toast || !toastMsg) return;

    toastMsg.textContent = String(message || '');
    toast.classList.toggle('is-error', Boolean(isError));
    toast.classList.add('is-visible');

    if (toastTimer) {
      window.clearTimeout(toastTimer);
    }

    toastTimer = window.setTimeout(() => {
      toast.classList.remove('is-visible');
    }, TOAST_DURATION_MS);
  }

  /**
   * 2. Halaman List (/transaksi): Live Search, Filter, Event Delegation & Custom Modal
   */
  function initListPage() {
    const tbody = document.getElementById('transaksiTbody');
    const searchInput = document.getElementById('searchInput');
    const clearSearch = document.getElementById('clearSearch');
    const filterMetode = document.getElementById('filterMetode');
    const filterStatus = document.getElementById('filterStatus');
    const dataCounter = document.getElementById('dataCounter');

    const deleteModal = document.getElementById('deleteModal');
    const deleteModalDesc = document.getElementById('deleteModalDesc');
    const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');

    if (!tbody) return;

    let pendingForm = null;
    let lastFocusedTrigger = null;

    function getDataRows() {
      return Array.from(tbody.querySelectorAll('tr')).filter(
        (row) => !row.dataset.emptyRow && row.querySelectorAll('td').length > 1
      );
    }

    function applyFilters() {
      const keyword = (searchInput ? searchInput.value : '').trim().toLowerCase();
      const metodeVal = (filterMetode ? filterMetode.value : '').trim().toLowerCase();
      const statusVal = (filterStatus ? filterStatus.value : '').trim().toLowerCase();

      const rows = getDataRows();
      let visibleCount = 0;

      rows.forEach((row) => {
        const memberAttr = (row.dataset.member || '').toLowerCase();
        const metodeAttr = (row.dataset.metode || '').toLowerCase();
        const statusAttr = (row.dataset.status || '').toLowerCase();
        const rowText = (row.textContent || '').toLowerCase();

        const matchSearch =
          !keyword || memberAttr.includes(keyword) || rowText.includes(keyword);
        const matchMetode = !metodeVal || metodeAttr === metodeVal;
        const matchStatus = !statusVal || statusAttr === statusVal;

        const isMatch = matchSearch && matchMetode && matchStatus;
        row.classList.toggle('is-hidden', !isMatch);

        if (isMatch) {
          visibleCount += 1;
        }
      });

      if (clearSearch) {
        clearSearch.classList.toggle('is-hidden', keyword.length === 0);
      }

      if (dataCounter) {
        dataCounter.textContent = `Menampilkan ${visibleCount} data transaksi`;
      }
    }

    function openDeleteModal(form, triggerBtn) {
      if (!deleteModal || !form) return;

      pendingForm = form;
      lastFocusedTrigger = triggerBtn || null;

      const memberName = form.dataset.memberName || 'transaksi ini';
      if (deleteModalDesc) {
        deleteModalDesc.textContent = `Apakah Anda yakin ingin menghapus transaksi milik ${memberName}?`;
      }

      deleteModal.classList.add('is-open');
      deleteModal.setAttribute('aria-hidden', 'false');

      if (confirmDeleteBtn) {
        confirmDeleteBtn.focus();
      }
    }

    function closeDeleteModal() {
      if (!deleteModal) return;

      deleteModal.classList.remove('is-open');
      deleteModal.setAttribute('aria-hidden', 'true');
      pendingForm = null;

      if (lastFocusedTrigger && typeof lastFocusedTrigger.focus === 'function') {
        lastFocusedTrigger.focus();
        lastFocusedTrigger = null;
      }
    }

    // Filter & Search Listeners
    if (searchInput) {
      searchInput.addEventListener('input', applyFilters);
    }

    if (clearSearch) {
      clearSearch.addEventListener('click', () => {
        if (!searchInput) return;
        searchInput.value = '';
        applyFilters();
        searchInput.focus();
      });
    }

    if (filterMetode) {
      filterMetode.addEventListener('change', applyFilters);
    }

    if (filterStatus) {
      filterStatus.addEventListener('change', applyFilters);
    }

    // Event delegation di tbody untuk tombol Hapus
    tbody.addEventListener('click', (event) => {
      const btn = event.target.closest('.js-delete-trigger');
      if (!btn || !tbody.contains(btn)) return;

      const form = btn.closest('form.trx-delete-form');
      if (!form) return;

      openDeleteModal(form, btn);
    });

    // Kontrol Modal (Batal, backdrop, Escape, Ya Hapus)
    if (deleteModal) {
      deleteModal.addEventListener('click', (event) => {
        const closeTarget = event.target.closest('[data-modal-close="true"]');
        if (closeTarget) {
          closeDeleteModal();
        }
      });
    }

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && deleteModal && deleteModal.classList.contains('is-open')) {
        closeDeleteModal();
      }
    });

    if (confirmDeleteBtn) {
      confirmDeleteBtn.addEventListener('click', () => {
        if (!pendingForm) return;
        const formToSubmit = pendingForm;
        pendingForm = null;
        deleteModal.classList.remove('is-open');
        deleteModal.setAttribute('aria-hidden', 'true');
        showToast('Menghapus data transaksi...');
        formToSubmit.submit();
      });
    }

    // Render counter awal saat halaman dibuka
    applyFilters();
  }

  /**
   * 3. Halaman Form (/transaksi/tambah & /transaksi/edit/:id): Validasi, Auto-fill & Live Preview
   */
  function initFormPage() {
    const form = document.getElementById('transaksiForm');
    if (!form) return;

    const idMember = document.getElementById('id_member');
    const idPaket = document.getElementById('id_paket');
    const tanggalInput = document.getElementById('tanggal_transaksi');
    const metodeSelect = document.getElementById('metode_bayar');
    const statusSelect = document.getElementById('status_bayar');
    const totalInput = document.getElementById('total_bayar');

    const previewMember = document.getElementById('previewMember');
    const previewPaket = document.getElementById('previewPaket');
    const previewTanggal = document.getElementById('previewTanggal');
    const previewMeta = document.getElementById('previewMeta');
    const previewTotal = document.getElementById('previewTotal');

    const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
    const POSITIVE_INT_REGEX = /^[1-9]\d*$/;
    const ALLOWED_METODE = new Set(['Tunai', 'Transfer', 'QRIS']);
    const ALLOWED_STATUS = new Set(['Lunas', 'Belum Lunas']);

    function setFieldState(field, isValid, message = '') {
      if (!field) return;

      field.classList.toggle('is-valid', isValid);
      field.classList.toggle('is-invalid', !isValid);

      const errorEl = form.querySelector(`[data-error-for="${field.id}"]`);
      if (errorEl) {
        errorEl.textContent = isValid ? '' : message;
      }
    }

    function validateField(field) {
      if (!field) return true;

      const value = String(field.value || '').trim();

      switch (field.id) {
        case 'id_member': {
          const ok = value.length > 0;
          setFieldState(field, ok, 'Silakan pilih member terlebih dahulu.');
          return ok;
        }
        case 'id_paket': {
          const ok = value.length > 0;
          setFieldState(field, ok, 'Silakan pilih paket terlebih dahulu.');
          return ok;
        }
        case 'tanggal_transaksi': {
          const ok = DATE_REGEX.test(value);
          setFieldState(field, ok, 'Tanggal harus berformat YYYY-MM-DD.');
          return ok;
        }
        case 'metode_bayar': {
          const ok = ALLOWED_METODE.has(value);
          setFieldState(field, ok, 'Pilih metode pembayaran yang valid.');
          return ok;
        }
        case 'status_bayar': {
          const ok = ALLOWED_STATUS.has(value);
          setFieldState(field, ok, 'Pilih status pembayaran yang valid.');
          return ok;
        }
        case 'total_bayar': {
          const ok = POSITIVE_INT_REGEX.test(value);
          setFieldState(field, ok, 'Total bayar harus berupa angka bulat lebih dari 0.');
          return ok;
        }
        default:
          return true;
      }
    }

    function formatRupiah(amount) {
      const num = Number(amount);
      if (!Number.isFinite(num) || num <= 0) return 'Rp 0';
      return `Rp ${num.toLocaleString('id-ID')}`;
    }

    function updatePreview() {
      const selectedMemberOpt = idMember && idMember.selectedOptions[0];
      const memberLabel =
        selectedMemberOpt && selectedMemberOpt.value
          ? selectedMemberOpt.dataset.label || selectedMemberOpt.textContent.trim()
          : '-';

      const selectedPaketOpt = idPaket && idPaket.selectedOptions[0];
      const paketLabel =
        selectedPaketOpt && selectedPaketOpt.value
          ? selectedPaketOpt.dataset.nama || selectedPaketOpt.textContent.trim()
          : '-';

      const tanggalLabel = tanggalInput && tanggalInput.value ? tanggalInput.value : '-';
      const metodeLabel = metodeSelect && metodeSelect.value ? metodeSelect.value : '-';
      const statusLabel = statusSelect && statusSelect.value ? statusSelect.value : '-';
      const totalVal = totalInput ? Number(totalInput.value) : 0;

      if (previewMember) previewMember.textContent = memberLabel;
      if (previewPaket) previewPaket.textContent = paketLabel;
      if (previewTanggal) previewTanggal.textContent = tanggalLabel;
      if (previewMeta) previewMeta.textContent = `${metodeLabel} • ${statusLabel}`;
      if (previewTotal) previewTotal.textContent = formatRupiah(totalVal);
    }

    // Auto-fill total_bayar dari data-harga paket jika masih kosong atau 0
    if (idPaket && totalInput) {
      idPaket.addEventListener('change', () => {
        const selectedOpt = idPaket.selectedOptions[0];
        const harga = selectedOpt ? Number(selectedOpt.dataset.harga || 0) : 0;
        const currentTotal = Number(totalInput.value || 0);

        if (harga > 0 && (!totalInput.value || currentTotal === 0)) {
          totalInput.value = String(harga);
          validateField(totalInput);
        }

        validateField(idPaket);
        updatePreview();
      });
    }

    const fields = Array.from(form.querySelectorAll('.trx-field'));
    fields.forEach((field) => {
      const eventName = field.tagName === 'SELECT' ? 'change' : 'input';
      field.addEventListener(eventName, () => {
        validateField(field);
        updatePreview();
      });
      field.addEventListener('blur', () => {
        validateField(field);
      });
    });

    form.addEventListener('submit', (event) => {
      let allValid = true;
      let firstInvalid = null;

      fields.forEach((field) => {
        const ok = validateField(field);
        if (!ok) {
          allValid = false;
          if (!firstInvalid) {
            firstInvalid = field;
          }
        }
      });

      if (!allValid) {
        event.preventDefault();
        showToast('Periksa kembali field yang masih belum valid.', true);
        if (firstInvalid && typeof firstInvalid.focus === 'function') {
          firstInvalid.focus();
        }
      }
    });

    // Sinkronisasi awal pratinjau (berguna saat mode edit)
    updatePreview();
  }

  document.addEventListener('DOMContentLoaded', () => {
    initListPage();
    initFormPage();
  });
})();