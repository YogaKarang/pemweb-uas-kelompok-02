document.addEventListener('DOMContentLoaded', () => {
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
    }, 3200);
  };

  const formatTanggalId = (rawDate) => {
    if (!rawDate) return '-';
    const iso = String(rawDate).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '-';
    return new Date(`${iso}T00:00:00`).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  // =========================================================================
  // 1. HALAMAN DAFTAR BOOKING (booking-list.ejs) — Zero-Reload Fetch API
  // =========================================================================
  const tableBody = document.getElementById('bookingTableBody');
  const searchInput = document.getElementById('bookingSearch');
  const statusFilter = document.getElementById('bookingStatusFilter');
  const countShown = document.getElementById('bookingCountShown');
  const countTotal = document.getElementById('bookingCountTotal');

  // Custom Modal Hapus
  const deleteModal = document.getElementById('bookingDeleteModal');
  const deleteInfoText = document.getElementById('bookingDeleteInfo');
  const confirmDeleteBtn = document.getElementById('btnConfirmDeleteBooking');
  let pendingDeleteId = null;
  let pendingDeleteLabel = '';

  // Custom Modal Detail
  const detailModal = document.getElementById('bookingDetailModal');
  const detailMember = document.getElementById('detailMember');
  const detailJenis = document.getElementById('detailJenis');
  const detailTanggal = document.getElementById('detailTanggal');
  const detailJam = document.getElementById('detailJam');
  const detailStatus = document.getElementById('detailStatus');
  const detailCatatan = document.getElementById('detailCatatan');

  let cachedBookings = [];
  let searchTimer = null;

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
    pendingDeleteId = null;
    pendingDeleteLabel = '';
  };

  document.querySelectorAll('.booking-modal-overlay').forEach((overlay) => {
    overlay.addEventListener('click', (event) => {
      if (event.target === overlay || event.target.closest('[data-modal-close]')) {
        closeAllModals();
      }
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeAllModals();
  });

  const renderStateRow = (type, message) => {
    if (!tableBody) return;
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 8;

    const box = document.createElement('div');
    box.className = 'booking-state-box';

    if (type === 'loading') {
      const spinner = document.createElement('div');
      spinner.className = 'booking-spinner';
      const label = document.createElement('span');
      label.textContent = message || 'Memuat data booking...';
      box.append(spinner, label);
    } else if (type === 'error') {
      box.classList.add('booking-state-box--error');
      const label = document.createElement('span');
      label.textContent = message || 'Gagal memuat data booking.';
      const retryBtn = document.createElement('button');
      retryBtn.type = 'button';
      retryBtn.className = 'booking-btn-retry js-btn-retry';
      retryBtn.textContent = 'Coba Lagi';
      box.append(label, retryBtn);
    } else {
      const label = document.createElement('span');
      label.textContent = message || 'Belum ada data booking latihan terdaftar.';
      box.append(label);
    }

    td.append(box);
    tr.append(td);
    tableBody.replaceChildren(tr);
  };

  const createBadgeSpan = (status) => {
    const span = document.createElement('span');
    span.className = 'badge-status';
    if (status === 'Selesai') {
      span.classList.add('badge-status--active');
    } else if (status === 'Dibatalkan') {
      span.classList.add('badge-status--inactive');
    } else {
      span.classList.add('badge-status--booked');
    }
    span.textContent = status || 'Dipesan';
    return span;
  };

  const renderBookingRows = (rows) => {
    if (!tableBody) return;

    const selectedStatus = statusFilter?.value || 'Semua';
    const filtered = rows.filter(
      (b) => selectedStatus === 'Semua' || (b.status || 'Dipesan') === selectedStatus
    );

    if (countShown) countShown.textContent = String(filtered.length);
    if (countTotal) countTotal.textContent = String(rows.length);

    if (filtered.length === 0) {
      const msg =
        (searchInput?.value || '').trim() || selectedStatus !== 'Semua'
          ? 'Tidak ada data booking yang cocok dengan pencarian atau filter.'
          : 'Belum ada data booking latihan terdaftar.';
      renderStateRow('empty', msg);
      return;
    }

    const fragment = document.createDocumentFragment();

    filtered.forEach((b, idx) => {
      const memberName = b.nama_member || `Member #${b.id_member}`;
      const tanggalText = formatTanggalId(b.tanggal_iso || b.tanggal_booking);
      const jamText = b.jam_mulai ? String(b.jam_mulai).slice(0, 5) : '-';
      const catatanText = b.catatan || '-';
      const statusText = b.status || 'Dipesan';

      const tr = document.createElement('tr');
      tr.dataset.bookingRow = '';
      tr.dataset.id = String(b.id);
      tr.dataset.member = memberName;
      tr.dataset.jenis = b.jenis_latihan || '-';
      tr.dataset.tanggal = tanggalText;
      tr.dataset.jam = jamText;
      tr.dataset.catatan = catatanText;
      tr.dataset.status = statusText;

      const tdNo = document.createElement('td');
      tdNo.className = 'text-center';
      tdNo.textContent = String(idx + 1);

      const tdMember = document.createElement('td');
      const strongMember = document.createElement('strong');
      strongMember.textContent = memberName;
      tdMember.append(strongMember);

      const tdJenis = document.createElement('td');
      const iconJenis = document.createElement('i');
      iconJenis.className = 'fa-solid fa-dumbbell text-muted';
      tdJenis.append(iconJenis, ` ${b.jenis_latihan || '-'}`);

      const tdTanggal = document.createElement('td');
      tdTanggal.textContent = tanggalText;

      const tdJam = document.createElement('td');
      tdJam.textContent = jamText;

      const tdCatatan = document.createElement('td');
      tdCatatan.style.maxWidth = '220px';
      tdCatatan.textContent = catatanText;

      const tdStatus = document.createElement('td');
      tdStatus.className = 'text-center';
      tdStatus.append(createBadgeSpan(statusText));

      const tdAksi = document.createElement('td');
      tdAksi.className = 'text-center';
      const actions = document.createElement('div');
      actions.className = 'booking-actions';

      const btnDetail = document.createElement('button');
      btnDetail.type = 'button';
      btnDetail.className = 'btn-action btn-action--detail js-btn-detail';
      const icDetail = document.createElement('i');
      icDetail.className = 'fa-solid fa-eye';
      btnDetail.append(icDetail, ' Detail');

      const linkEdit = document.createElement('a');
      linkEdit.href = `/booking/edit/${encodeURIComponent(b.id)}`;
      linkEdit.className = 'btn-action btn-action--edit';
      const icEdit = document.createElement('i');
      icEdit.className = 'fa-solid fa-pen-to-square';
      linkEdit.append(icEdit, ' Edit');

      const btnDelete = document.createElement('button');
      btnDelete.type = 'button';
      btnDelete.className = 'btn-action btn-action--delete js-btn-delete';
      const icDel = document.createElement('i');
      icDel.className = 'fa-solid fa-trash';
      btnDelete.append(icDel, ' Hapus');

      actions.append(btnDetail, linkEdit, btnDelete);
      tdAksi.append(actions);

      tr.append(tdNo, tdMember, tdJenis, tdTanggal, tdJam, tdCatatan, tdStatus, tdAksi);
      fragment.append(tr);
    });

    tableBody.replaceChildren(fragment);
  };

  const fetchBookings = async (query = '') => {
    if (!tableBody) return;
    renderStateRow('loading', 'Memuat data booking...');

    try {
      const url = query
        ? `/api/booking?q=${encodeURIComponent(query)}`
        : '/api/booking';
      const res = await fetch(url, {
        headers: { Accept: 'application/json' },
      });
      const hasil = await res.json().catch(() => ({}));
      if (!res.ok || hasil.sukses === false) {
        throw new Error(hasil.pesan || `HTTP Error ${res.status}`);
      }

      cachedBookings = Array.isArray(hasil.data) ? hasil.data : [];
      renderBookingRows(cachedBookings);
    } catch (err) {
      if (countShown) countShown.textContent = '0';
      if (countTotal) countTotal.textContent = '0';
      renderStateRow('error', err.message || 'Tidak dapat terhubung ke server.');
    }
  };

  if (tableBody) {
    tableBody.addEventListener('click', (event) => {
      if (event.target.closest('.js-btn-retry')) {
        fetchBookings((searchInput?.value || '').trim());
        return;
      }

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
        const row = deleteBtn.closest('tr[data-booking-row]');
        if (!row) return;

        pendingDeleteId = row.dataset.id;
        pendingDeleteLabel = `${row.dataset.jenis || 'latihan'} (${row.dataset.member || 'member'})`;
        if (deleteInfoText) {
          deleteInfoText.textContent = `Hapus booking "${pendingDeleteLabel}"? Data yang dihapus tidak bisa dikembalikan.`;
        }
        openModal(deleteModal);
      }
    });

    if (confirmDeleteBtn) {
      confirmDeleteBtn.addEventListener('click', async () => {
        if (!pendingDeleteId) return;
        const idToDelete = pendingDeleteId;
        confirmDeleteBtn.disabled = true;
        confirmDeleteBtn.textContent = 'Menghapus...';

        try {
          const res = await fetch(`/api/booking/${encodeURIComponent(idToDelete)}`, {
            method: 'DELETE',
            headers: { Accept: 'application/json' },
          });
          const hasil = await res.json().catch(() => ({}));
          if (!res.ok || hasil.sukses === false) {
            throw new Error(hasil.pesan || `HTTP Error ${res.status}`);
          }

          closeAllModals();
          showToast(hasil.pesan || 'Booking berhasil dihapus.', 'success');
          await fetchBookings((searchInput?.value || '').trim());
        } catch (err) {
          closeAllModals();
          showToast(err.message || 'Gagal menghapus booking.', 'error');
        } finally {
          confirmDeleteBtn.disabled = false;
          confirmDeleteBtn.textContent = 'Ya, Hapus';
        }
      });
    }

    if (searchInput) {
      searchInput.addEventListener('input', () => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
          fetchBookings(searchInput.value.trim());
        }, 300);
      });
    }

    if (statusFilter) {
      statusFilter.addEventListener('change', () => {
        renderBookingRows(cachedBookings);
      });
    }

    fetchBookings();
  }

  // =========================================================================
  // 2. HALAMAN FORM BOOKING (booking-form.ejs) — Async POST / PUT JSON
  // =========================================================================
  const bookingForm = document.getElementById('bookingForm');
  if (bookingForm) {
    const submitBtn = bookingForm.querySelector('button[type="submit"]');
    const feedbackEl = document.getElementById('bookingFormFeedback');
    const apiUrl = bookingForm.dataset.apiUrl || '/api/booking';
    const apiMethod = (bookingForm.dataset.apiMethod || 'POST').toUpperCase();

    const setFeedback = (msg, type = 'error') => {
      if (!feedbackEl) return;
      feedbackEl.textContent = msg;
      feedbackEl.classList.remove('is-error', 'is-success');
      if (msg) feedbackEl.classList.add(type === 'success' ? 'is-success' : 'is-error');
    };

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

    const previewEls = {
      member: document.getElementById('previewMember'),
      jenis: document.getElementById('previewJenis'),
      tanggal: document.getElementById('previewTanggal'),
      jam: document.getElementById('previewJam'),
      status: document.getElementById('previewStatus'),
      catatan: document.getElementById('previewCatatan'),
    };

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
        previewEls.tanggal.textContent = formatTanggalId(fields.tanggal_booking.value);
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

    Object.keys(fields).forEach((key) => {
      const el = fields[key];
      if (!el) return;
      const eventName = el.tagName === 'SELECT' || el.type === 'date' || el.type === 'time' ? 'change' : 'input';
      el.addEventListener(eventName, () => {
        validateField(key);
        updateLivePreview();
        setFeedback('');
      });
    });

    bookingForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      setFeedback('');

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
        showToast('Periksa kembali kolom yang masih bertanda merah.', 'error');
        if (firstInvalidEl) firstInvalidEl.focus();
        return;
      }

      const payload = {
        id_member: Number(fields.id_member.value),
        jenis_latihan: fields.jenis_latihan.value.trim(),
        tanggal_booking: fields.tanggal_booking.value.trim(),
        jam_mulai: fields.jam_mulai.value.trim().slice(0, 5),
        status: fields.status.value.trim(),
        catatan: fields.catatan.value.trim(),
      };

      const originalLabel = submitBtn ? submitBtn.textContent : 'Simpan Data';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Menyimpan...';
      }

      try {
        const res = await fetch(apiUrl, {
          method: apiMethod,
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(payload),
        });
        const hasil = await res.json().catch(() => ({}));
        if (!res.ok || hasil.sukses === false) {
          throw new Error(hasil.pesan || `HTTP Error ${res.status}`);
        }

        showToast(hasil.pesan || 'Booking berhasil disimpan.', 'success');
        setFeedback(hasil.pesan || 'Booking berhasil disimpan.', 'success');

        if (apiMethod === 'POST') {
          bookingForm.reset();
          Object.keys(fields).forEach((key) => {
            fields[key]?.classList.remove('is-valid', 'is-invalid');
            if (errorEls[key]) errorEls[key].textContent = '';
          });
          updateLivePreview();
        }
      } catch (err) {
        const msg = err.message || 'Gagal menghubungi server. Periksa koneksi Anda.';
        setFeedback(msg, 'error');
        showToast(msg, 'error');
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = originalLabel;
        }
      }
    });

    updateLivePreview();
  }
});