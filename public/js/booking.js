document.addEventListener('DOMContentLoaded', () => {
  // Helper: Toast notification (pengganti alert)
  const toastEl = document.getElementById('bookingToast');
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

  // =========================================================================
  // 1. HALAMAN DAFTAR BOOKING (booking-list.ejs)
  // =========================================================================
  const tableBody = document.getElementById('bookingTableBody');
  const searchInput = document.getElementById('bookingSearch');
  const statusFilter = document.getElementById('bookingStatusFilter');
  const countShown = document.getElementById('bookingCountShown');
  const countTotal = document.getElementById('bookingCountTotal');
  const emptyFilterRow = document.getElementById('bookingEmptyFilter');

  // Custom Modal Hapus
  const deleteModal = document.getElementById('bookingDeleteModal');
  const deleteInfoText = document.getElementById('bookingDeleteInfo');
  const confirmDeleteBtn = document.getElementById('btnConfirmDeleteBooking');
  let pendingDeleteForm = null;

  // Custom Modal Detail
  const detailModal = document.getElementById('bookingDetailModal');
  const detailMember = document.getElementById('detailMember');
  const detailJenis = document.getElementById('detailJenis');
  const detailTanggal = document.getElementById('detailTanggal');
  const detailJam = document.getElementById('detailJam');
  const detailStatus = document.getElementById('detailStatus');
  const detailCatatan = document.getElementById('detailCatatan');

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

  // Tutup modal via tombol Batal / X atau klik area luar overlay
  document.querySelectorAll('.booking-modal-overlay').forEach((overlay) => {
    overlay.addEventListener('click', (event) => {
      if (event.target === overlay || event.target.closest('[data-modal-close]')) {
        closeAllModals();
      }
    });
  });

  // Tutup modal via tombol Escape
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeAllModals();
    }
  });

  // Event Delegation pada <tbody> untuk tombol Detail dan Hapus
  if (tableBody) {
    tableBody.addEventListener('click', (event) => {
      const detailBtn = event.target.closest('.js-btn-detail');
      if (detailBtn) {
        const row = detailBtn.closest('tr[data-booking-row]');
        if (!row) return;

        if (detailMember) detailMember.textContent = row.dataset.member || '-';
        if (detailJenis) detailJenis.textContent = row.dataset.jenis || '-';
        if (detailTanggal) detailTanggal.textContent = row.dataset.tanggal || '-';
        if (detailJam) detailJam.textContent = row.dataset.jam || '-';
        if (detailStatus) detailStatus.textContent = row.dataset.status || '-';
        if (detailCatatan) detailCatatan.textContent = row.dataset.catatan || '-';

        openModal(detailModal);
        return;
      }

      const deleteBtn = event.target.closest('.js-btn-delete');
      if (deleteBtn) {
        event.preventDefault();
        const form = deleteBtn.closest('form');
        const row = deleteBtn.closest('tr[data-booking-row]');
        if (!form) return;

        pendingDeleteForm = form;
        const memberName = row?.dataset.member || 'member ini';
        const jenis = row?.dataset.jenis || 'latihan';
        if (deleteInfoText) {
          deleteInfoText.textContent = `Hapus booking "${jenis}" atas nama ${memberName}? Data yang dihapus tidak bisa dikembalikan.`;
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

  // Live Search & Filter Status tanpa reload halaman
  const applyBookingFilter = () => {
    if (!tableBody) return;
    const rows = Array.from(tableBody.querySelectorAll('tr[data-booking-row]'));
    const keyword = (searchInput?.value || '').trim().toLowerCase();
    const selectedStatus = statusFilter?.value || 'Semua';
    let visibleCount = 0;

    rows.forEach((row) => {
      const searchable = [
        row.dataset.member || '',
        row.dataset.jenis || '',
        row.dataset.catatan || '',
        row.dataset.tanggal || '',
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

  if (searchInput) searchInput.addEventListener('input', applyBookingFilter);
  if (statusFilter) statusFilter.addEventListener('change', applyBookingFilter);
  applyBookingFilter();

  // =========================================================================
  // 2. HALAMAN FORM BOOKING (booking-form.ejs)
  // =========================================================================
  const bookingForm = document.getElementById('bookingForm');
  if (bookingForm) {
    const fields = {
      id_member: document.getElementById('id_member'),
      jenis_latihan: document.getElementById('jenis_latihan'),
      tanggal_booking: document.getElementById('tanggal_booking'),
      jam_mulai: document.getElementById('jam_mulai'),
      status: document.getElementById('status'),
      catatan: document.getElementById('catatan'),
    };

    const errorEls = {
      id_member: document.getElementById('err_id_member'),
      jenis_latihan: document.getElementById('err_jenis_latihan'),
      tanggal_booking: document.getElementById('err_tanggal_booking'),
      jam_mulai: document.getElementById('err_jam_mulai'),
      status: document.getElementById('err_status'),
      catatan: document.getElementById('err_catatan'),
    };

    const charCountEl = document.getElementById('catatanCharCount');

    // Elemen Live Preview
    const previewEls = {
      member: document.getElementById('previewMember'),
      jenis: document.getElementById('previewJenis'),
      tanggal: document.getElementById('previewTanggal'),
      jam: document.getElementById('previewJam'),
      status: document.getElementById('previewStatus'),
      catatan: document.getElementById('previewCatatan'),
    };

    // Pola Regex validasi sisi klien
    const validators = {
      id_member: (val) => ({
        valid: /^[1-9]\d*$/.test(val.trim()),
        message: 'Pilih salah satu member terlebih dahulu.',
      }),
      jenis_latihan: (val) => ({
        valid: /^(Gym Bebas|Kelas Yoga|Zumba|Personal Trainer)$/.test(val.trim()),
        message: 'Pilih salah satu jenis latihan yang tersedia.',
      }),
      tanggal_booking: (val) => ({
        valid: /^\d{4}-\d{2}-\d{2}$/.test(val.trim()),
        message: 'Pilih tanggal latihan yang valid.',
      }),
      jam_mulai: (val) => ({
        valid: /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(val.trim()),
        message: 'Masukkan jam mulai dengan format JJ:MM yang valid.',
      }),
      status: (val) => ({
        valid: /^(Dipesan|Selesai|Dibatalkan)$/.test(val.trim()),
        message: 'Pilih status booking yang valid.',
      }),
      catatan: (val) => ({
        valid: val.length <= 200,
        message: 'Catatan maksimal 200 karakter.',
      }),
    };

    const validateField = (key) => {
      const inputEl = fields[key];
      const errEl = errorEls[key];
      if (!inputEl || !errEl) return true;

      const { valid, message } = validators[key](inputEl.value || '');
      inputEl.classList.remove('is-valid', 'is-invalid');

      if (key === 'catatan' && !inputEl.value.trim()) {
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
      if (previewEls.member && fields.id_member) {
        const selectedOption = fields.id_member.options[fields.id_member.selectedIndex];
        previewEls.member.textContent =
          fields.id_member.value && selectedOption ? selectedOption.textContent.trim() : '-';
      }

      if (previewEls.jenis && fields.jenis_latihan) {
        previewEls.jenis.textContent = fields.jenis_latihan.value.trim() || '-';
      }

      if (previewEls.tanggal && fields.tanggal_booking) {
        const rawDate = fields.tanggal_booking.value;
        if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
          const parsed = new Date(`${rawDate}T00:00:00`);
          previewEls.tanggal.textContent = parsed.toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          });
        } else {
          previewEls.tanggal.textContent = '-';
        }
      }

      if (previewEls.jam && fields.jam_mulai) {
        previewEls.jam.textContent = fields.jam_mulai.value.slice(0, 5) || '-';
      }

      if (previewEls.status && fields.status) {
        previewEls.status.textContent = fields.status.value || '-';
      }

      if (previewEls.catatan && fields.catatan) {
        previewEls.catatan.textContent = fields.catatan.value.trim() || '-';
      }

      if (charCountEl && fields.catatan) {
        charCountEl.textContent = `${fields.catatan.value.length} / 200 karakter`;
      }
    };

    // Validasi real-time saat mengetik / memilih
    Object.keys(fields).forEach((key) => {
      const el = fields[key];
      if (!el) return;
      const eventName = el.tagName === 'SELECT' || el.type === 'date' || el.type === 'time' ? 'change' : 'input';
      el.addEventListener(eventName, () => {
        validateField(key);
        updateLivePreview();
      });
    });

    // Validasi akhir saat submit
    bookingForm.addEventListener('submit', (event) => {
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