// =======================
// API URL
// =======================
const COURSE_API = 'http://localhost:8000/courses';
const REVIEW_API = 'http://localhost:3003/reviews';
const urlParams = new URLSearchParams(window.location.search);
const courseId = urlParams.get('id');

// =======================
// INDEX.HTML → daftar kursus
// =======================
async function loadCourses() {
    const container = document.getElementById('courses');
    if (!container) return;

    try {
        const res = await fetch(COURSE_API);
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        const courses = await res.json();

        container.innerHTML = '';
        courses.forEach(course => {
            const dateStr = course.tanggal_dibuat || course.created_at || new Date().toISOString();
            const dateFormatted = new Date(dateStr).toLocaleDateString();

            const a = document.createElement('a');
            a.href = `course-detail.html?id=${course.id}`;
            a.className = 'list-group-item list-group-item-action';
            a.textContent = `${course.title} - ${dateFormatted}`;
            container.appendChild(a);
        });
    } catch (err) {
        console.error('Error loading courses:', err);
        container.innerHTML = '<div class="alert alert-danger">Gagal memuat daftar kursus.</div>';
    }
}

// =======================
// ADD-COURSE.HTML → tambah kursus
// =======================
function setupAddCourseForm() {
    const form = document.getElementById('courseForm');
    if (!form) return;

    form.addEventListener('submit', async e => {
        e.preventDefault();
        const title = document.getElementById('title').value.trim();
        const description = document.getElementById('description').value.trim();

        if (!title || !description) return alert('Semua field wajib diisi');

        const submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn) submitBtn.disabled = true;

        try {
            const res = await fetch(COURSE_API, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title, description })
            });

            if (res.ok) {
                alert('Kursus berhasil ditambahkan!');
                window.location.href = 'index.html';
            } else {
                let data;
                try { data = await res.json(); } catch (_) { data = { message: 'Gagal menambahkan kursus' }; }
                alert('Error: ' + (data.message || 'Gagal menambahkan kursus'));
            }
        } catch (err) {
            console.error('Error adding course:', err);
            alert('Terjadi kesalahan server.');
        } finally {
            if (submitBtn) submitBtn.disabled = false;
        }
    });
}

// =======================
// COURSE-DETAIL.HTML → load detail kursus & review
// =======================
async function loadCourseDetail(courseId) {
    const courseTitleEl = document.getElementById('courseTitle');
    if (!courseTitleEl) return;

    try {
        const courseRes = await fetch(COURSE_API);
        if (!courseRes.ok) throw new Error('Gagal memuat kursus');
        const courses = await courseRes.json();
        const course = courses.find(c => c.id == courseId);
        if (!course) return alert('Kursus tidak ditemukan!');

        document.getElementById('courseTitle').textContent = course.title || 'Judul kosong';
        document.getElementById('courseDescription').textContent = course.description || 'Deskripsi kosong';
        const dateStr = course.tanggal_dibuat || course.created_at || new Date().toISOString();
        document.getElementById('courseDate').textContent = new Date(dateStr).toLocaleDateString();

        await loadReviews(courseId);
    } catch (err) {
        console.error('Error loading course detail:', err);
        alert('Gagal memuat detail kursus');
    }
}

// =======================
// Load review & pagination
// =======================
async function loadReviews(courseId, page = 1, limit = 20) {
    const reviewList = document.getElementById('reviewList');
    if (!reviewList) return;
    reviewList.innerHTML = 'Loading...';

    try {
        const res = await fetch(`${REVIEW_API}/${courseId}?page=${page}&limit=${limit}`);
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        const reviews = await res.json();

        reviewList.innerHTML = '';
        if (reviews.length === 0) {
            reviewList.innerHTML = '<li class="list-group-item">Belum ada review</li>';
        } else {
            reviews.forEach(r => {
                const li = document.createElement('li');
                li.className = 'list-group-item';
                li.textContent = `Rating: ${r.rating} | ${r.review_text}`;
                reviewList.appendChild(li);
            });
        }

        const pagination = document.getElementById('reviewPagination');
        if (pagination) {
            pagination.innerHTML = `
                <button class="btn btn-sm btn-primary me-2" onclick="loadReviews(${courseId}, ${page-1})" ${page===1?'disabled':''}>Prev</button>
                <button class="btn btn-sm btn-primary" onclick="loadReviews(${courseId}, ${page+1})">Next</button>
            `;
        }
    } catch (err) {
        console.error('Error loading reviews:', err);
        reviewList.innerHTML = '<li class="list-group-item text-danger">Gagal memuat review</li>';
    }
}

// =======================
// Form tambah review
// =======================
function setupReviewForm(courseId) {
    const form = document.getElementById('reviewForm');
    if (!form) return;

    form.replaceWith(form.cloneNode(true));
    const newForm = document.getElementById('reviewForm');

    newForm.addEventListener('submit', async e => {
        e.preventDefault();
        const rating = parseInt(document.getElementById('rating').value);
        const reviewText = document.getElementById('reviewText').value.trim();

        if (!rating || rating < 1 || rating > 5) return alert('Rating harus antara 1-5');
        if (!reviewText) return alert('Review tidak boleh kosong');

        const submitBtn = newForm.querySelector('button[type="submit"]');
        if (submitBtn) submitBtn.disabled = true;

        try {
            const res = await fetch(REVIEW_API, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ course_id: courseId, rating, review_text: reviewText })
            });

            if (res.ok) {
                newForm.reset();
                loadReviews(courseId);
            } else {
                let data;
                try { data = await res.json(); } catch (_) { data = { message: 'Gagal menambahkan review' }; }
                alert('Error: ' + (data.message || 'Gagal menambahkan review'));
            }
        } catch (err) {
            console.error('Error adding review:', err);
            alert('Terjadi kesalahan server.');
        } finally {
            if (submitBtn) submitBtn.disabled = false;
        }
    });
}

// =======================
// AUTO INIT
// =======================
loadCourses();
setupAddCourseForm();

if (courseId) {
    loadCourseDetail(courseId);
    setupReviewForm(courseId);
}
