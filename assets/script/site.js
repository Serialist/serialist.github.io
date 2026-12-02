/**
 * 静态站点的纯 UI 逻辑：主题切换、侧边抽屉、标题闪烁、看板娘按需加载、Mermaid/MathJax 渲染触发。
 */

// 主题管理
const ThemeManager = {
	btn: document.getElementById('theme-toggle'),
	icon: document.getElementById('theme-icon'),
	style: document.getElementById('markdown-style'),

	init() {
		const isDarkSaved = localStorage.getItem('darkMode') === 'true';
		this.set(isDarkSaved);
		if (this.btn) this.btn.onclick = () => this.set(!document.documentElement.classList.contains('dark-mode'));
	},

	set(isDark) {
		document.documentElement.classList.toggle('dark-mode', isDark);
		if (this.style) this.style.href = isDark ? SITE_CONFIG.DARK_STYLE : SITE_CONFIG.LIGHT_STYLE;
		if (this.icon) {
			this.icon.setAttribute('name', isDark ? 'dark_mode' : 'light_mode');
			this.icon.innerText = isDark ? 'dark_mode' : 'light_mode';
		}
		localStorage.setItem('darkMode', isDark);
	}
};

// 侧边抽屉
const drawer = {
	el: document.getElementById('side-drawer'),
	overlay: document.getElementById('drawer-overlay'),
	toggle(open) {
		this.el?.classList.toggle('active', open);
		document.body.style.overflow = open ? 'hidden' : '';
	}
};

document.getElementById('menu-btn')?.addEventListener('click', (e) => {
	e.stopPropagation();
	drawer.toggle(true);
});

drawer.overlay?.addEventListener('click', () => drawer.toggle(false));
drawer.el?.querySelector('.drawer-links')?.addEventListener('click', (e) => {
	if (e.target.closest('a')) drawer.toggle(false);
});

// 标题闪烁
window.onfocus = () => { document.title = SITE_CONFIG.IN_TITLE; };
window.onblur = () => { document.title = SITE_CONFIG.OUT_TITLE; };

// 右下角看板娘：仅宽屏时才加载并显示，避免移动端白白消耗流量
const kawaii = document.getElementById('sirinkawaii');
if (kawaii) {
	const checkKawaii = () => {
		if (window.innerWidth >= 768) {
			if (!kawaii.getAttribute('src') && kawaii.dataset.src) {
				kawaii.setAttribute('src', kawaii.dataset.src);
			}
			kawaii.style.display = 'block';
		} else {
			kawaii.style.display = 'none';
		}
	};
	checkKawaii();
	window.addEventListener('resize', checkKawaii);
}

// 初始化与渲染触发
document.addEventListener('DOMContentLoaded', () => {
	ThemeManager.init();

	const runMath = () => {
		if (window.MathJax) {
			MathJax.typesetClear();
			MathJax.typesetPromise().catch(console.error);
		}
	};

	if (window.mermaid) {
		mermaid.run({
			nodes: document.querySelectorAll('.language-mermaid')
		}).catch((err) => console.error('Mermaid Error:', err)).finally(runMath);
	} else {
		runMath();
	}
});
