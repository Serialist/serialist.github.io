/**
 * search.js —— 纯静态搜索与标签筛选逻辑（读取 /search.json）
 */
(function () {
	const input = document.getElementById('search-input');
	const clearBtn = document.getElementById('search-clear');
	const resetTagBtn = document.getElementById('tag-reset');
	const tagCloud = document.getElementById('tag-cloud');
	const statusEl = document.getElementById('search-status');
	const resultsEl = document.getElementById('search-results');

	if (!input || !resultsEl) return;

	let allPosts = [];
	let activeTag = '';
	let query = '';

	const escapeHtml = (str) =>
		String(str)
			.replace(/&/g, '&amp;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;')
			.replace(/"/g, '&quot;');

	const highlight = (text, q) => {
		const safe = escapeHtml(text);
		if (!q) return safe;
		const escapedQ = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
		return safe.replace(new RegExp(`(${escapedQ})`, 'gi'), '<mark>$1</mark>');
	};

	const syncUrl = () => {
		const params = new URLSearchParams();
		if (activeTag) params.set('tag', activeTag);
		if (query) params.set('q', query);
		const qs = params.toString();
		const target = qs ? `${location.pathname}?${qs}` : location.pathname;
		history.replaceState(null, '', target);
	};

	const updateTagButtons = () => {
		if (tagCloud) {
			tagCloud.querySelectorAll('.tag-chip').forEach((btn) => {
				btn.classList.toggle('active', btn.dataset.tag === activeTag);
			});
		}
		if (resetTagBtn) resetTagBtn.hidden = !activeTag;
		if (clearBtn) clearBtn.hidden = !query;
	};

	const buildSnippet = (post, q) => {
		if (!q) return post.excerpt || '';
		const content = post.content || post.excerpt || '';
		const idx = content.toLowerCase().indexOf(q.toLowerCase());
		if (idx === -1) return post.excerpt || '';
		const start = Math.max(0, idx - 36);
		const end = Math.min(content.length, idx + q.length + 84);
		return (start > 0 ? '…' : '') + content.slice(start, end) + (end < content.length ? '…' : '');
	};

	const render = () => {
		updateTagButtons();
		const qLower = query.trim().toLowerCase();

		const matched = allPosts.filter((post) => {
			if (activeTag && !(post.tags || []).includes(activeTag)) return false;
			if (!qLower) return true;
			const hay = `${post.title} ${(post.tags || []).join(' ')} ${post.content || ''}`.toLowerCase();
			return hay.includes(qLower);
		});

		const descParts = [];
		if (activeTag) descParts.push(`标签 #${activeTag}`);
		if (query.trim()) descParts.push(`关键词 “${query.trim()}”`);
		const prefix = descParts.length ? `${descParts.join(' + ')} · ` : '全部文章 · ';
		statusEl.textContent = `${prefix}共找到 ${matched.length} 篇`;

		if (!matched.length) {
			resultsEl.innerHTML = '<li class="search-empty">没有找到匹配的文章。</li>';
			return;
		}

		resultsEl.innerHTML = matched
			.map((post) => {
				const snippet = buildSnippet(post, query.trim());
				const tagsHtml = (post.tags || [])
					.map(
						(t) =>
							`<button type="button" class="tag-pill" data-pick-tag="${escapeHtml(t)}">#${escapeHtml(t)}</button>`
					)
					.join('');
				return `<li class="search-result-item">
					<div class="search-result-head">
						<a class="search-result-title" href="${escapeHtml(post.url)}">${highlight(post.title, query.trim())}</a>
						<span class="search-result-date">${escapeHtml(post.created || '')}</span>
					</div>
					${snippet ? `<p class="search-result-excerpt">${highlight(snippet, query.trim())}</p>` : ''}
					${tagsHtml ? `<div class="feed-tags">${tagsHtml}</div>` : ''}
				</li>`;
			})
			.join('');
	};

	const setTag = (tag) => {
		activeTag = activeTag === tag ? '' : tag;
		syncUrl();
		render();
	};

	input.addEventListener('input', () => {
		query = input.value;
		syncUrl();
		render();
	});

	if (clearBtn) {
		clearBtn.addEventListener('click', () => {
			query = '';
			input.value = '';
			syncUrl();
			render();
			input.focus();
		});
	}

	if (resetTagBtn) {
		resetTagBtn.addEventListener('click', () => {
			activeTag = '';
			syncUrl();
			render();
		});
	}

	if (tagCloud) {
		tagCloud.addEventListener('click', (e) => {
			const btn = e.target.closest('.tag-chip');
			if (btn) setTag(btn.dataset.tag || '');
		});
	}

	resultsEl.addEventListener('click', (e) => {
		const btn = e.target.closest('[data-pick-tag]');
		if (btn) {
			activeTag = btn.dataset.pickTag || '';
			syncUrl();
			render();
			window.scrollTo({ top: 0, behavior: 'smooth' });
		}
	});

	// 读取初始 URL 参数 (?tag=xxx&q=yyy)
	const initParams = new URLSearchParams(location.search);
	activeTag = initParams.get('tag') || '';
	query = initParams.get('q') || '';
	if (query) input.value = query;

	fetch('/search.json')
		.then((r) => {
			if (!r.ok) throw new Error(`HTTP ${r.status}`);
			return r.json();
		})
		.then((data) => {
			allPosts = Array.isArray(data) ? data : [];
			render();
		})
		.catch((err) => {
			statusEl.textContent = `加载搜索索引失败：${err.message}`;
		});
})();
