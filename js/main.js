/**
 * 主脚本
 * 功能模块：
 *   1. Ajax 加载 JSON 数据 (fetch + 兜底)
 *   2. 分类导航栏点击交互
 *   3. 首页搜索功能 (实时过滤)
 *   4. 分页功能
 *   5. 轮播图动态效果
 *   6. 当前用户浏览位置展示 (面包屑 + 滚动监听)
 *   7. 数字滚动动画 / 返回顶部 / 移动端菜单
 */
(function () {
    'use strict';

    /* ===== 0. 工具函数 ===== */
    function $(sel, ctx) { return (ctx || document).querySelector(sel); }
    function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
    function on(el, evt, fn) { if (el) el.addEventListener(evt, fn); }
    function escapeHTML(s) {
        return String(s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    /* ===== 1. 数据加载：Ajax/fetch 加载 data.json，失败回退到全局 SITE_DATA ===== */
    function loadData() {
        // 优先尝试 Ajax 加载 JSON 文件 (需通过 http 服务访问)
        if (window.fetch) {
            return fetch('js/data.json', { cache: 'no-cache' })
                .then(function (res) {
                    if (!res.ok) throw new Error('HTTP ' + res.status);
                    return res.json();
                })
                .catch(function (err) {
                    console.warn('[Ajax] 加载 data.json 失败，使用内置兜底数据：', err.message);
                    return window.SITE_DATA;
                });
        }
        // 老浏览器使用 XMLHttpRequest
        return new Promise(function (resolve) {
            var xhr = new XMLHttpRequest();
            xhr.open('GET', 'js/data.json', true);
            xhr.onreadystatechange = function () {
                if (xhr.readyState === 4) {
                    if (xhr.status === 200) {
                        try { resolve(JSON.parse(xhr.responseText)); return; }
                        catch (e) { /* fallthrough */ }
                    }
                    resolve(window.SITE_DATA);
                }
            };
            xhr.onerror = function () { resolve(window.SITE_DATA); };
            xhr.send();
        });
    }

    /* ===== 2. 导航栏交互 (点击切换分类 + 移动端展开) ===== */
    function initNav() {
        var navItems = $all('.nav-item');
        var nav = $('#mainNav');
        var toggle = $('#navToggle');

        // 桌面端：点击/悬浮切换激活状态，更新面包屑
        navItems.forEach(function (item) {
            var link = $('.nav-link', item);
            on(link, 'click', function (e) {
                var cat = item.getAttribute('data-cat') || '首页';
                navItems.forEach(function (n) { n.classList.remove('active'); });
                item.classList.add('active');
                updateBreadcrumb(cat);
                // 移动端点击展开/收起下拉
                if (window.innerWidth <= 768) {
                    e.preventDefault();
                    navItems.forEach(function (n) { if (n !== item) n.classList.remove('open-mobile'); });
                    item.classList.toggle('open-mobile');
                }
            });
        });

        // 移动端菜单按钮
        on(toggle, 'click', function () { nav.classList.toggle('open'); });

        // 顶部栏链接也更新面包屑
        $all('.top-nav a[data-cat]').forEach(function (a) {
            on(a, 'click', function () {
                updateBreadcrumb(a.getAttribute('data-cat'));
            });
        });
    }

    /* ===== 3. 面包屑 / 当前浏览位置展示 ===== */
    function updateBreadcrumb(text) {
        var cur = $('#crumbCurrent');
        if (cur) cur.textContent = text;
    }

    function initScrollSpy() {
        var sections = [
            { id: 'xyxw', name: '校园新闻' },
            { id: 'tzgg', name: '通知公告' },
            { id: 'mtjj', name: '媒体聚焦' },
            { id: 'data-stats', name: '数智东软' },
            { id: 'motto', name: '校训' },
            { id: 'links', name: '网站链接' },
            { id: 'footer', name: '页脚' }
        ];
        var header = $('#header');
        var backTop = $('#backTop');
        var sectionEl = $('#visitorSection');

        function onScroll() {
            var y = window.pageYOffset || document.documentElement.scrollTop;
            // 头部吸顶变色
            if (header) {
                if (y > 60) { header.classList.add('scrolled'); }
                else { header.classList.remove('scrolled'); }
            }
            if (backTop) {
                if (y > 60) { backTop.classList.add('show'); }
                else { backTop.classList.remove('show'); }
            }

            // 滚动监听：判断当前浏览位置
            var current = '顶部';
            for (var i = sections.length - 1; i >= 0; i--) {
                var el = document.getElementById(sections[i].id);
                if (el && y >= el.offsetTop - 140) { current = sections[i].name; break; }
            }
            var banner = $('#banner');
            if (banner && y < banner.offsetTop + 100) current = '顶部';
            if (sectionEl) sectionEl.textContent = current;
        }
        on(window, 'scroll', onScroll, { passive: true });
        onScroll();

        on(backTop, 'click', function () {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    /* ===== 4. 轮播图 ===== */
    function initBanner() {
        var slides = $all('.banner-slide');
        var dotsBox = $('#bannerDots');
        var prev = $('#bannerPrev');
        var next = $('#bannerNext');
        if (!slides.length) return;

        var idx = 0;
        var timer = null;

        // 生成圆点
        slides.forEach(function (_, i) {
            var s = document.createElement('span');
            if (i === 0) s.className = 'active';
            s.addEventListener('click', function () { go(i); });
            dotsBox.appendChild(s);
        });
        var dots = $all('span', dotsBox);

        function go(n) {
            slides[idx].classList.remove('active');
            dots[idx].classList.remove('active');
            idx = (n + slides.length) % slides.length;
            slides[idx].classList.add('active');
            dots[idx].classList.add('active');
        }
        function nextSlide() { go(idx + 1); }
        function prevSlide() { go(idx - 1); }
        function start() { stop(); timer = setInterval(nextSlide, 4500); }
        function stop() { if (timer) { clearInterval(timer); timer = null; } }

        on(next, 'click', nextSlide);
        on(prev, 'click', prevSlide);

        var banner = $('#banner');
        on(banner, 'mouseenter', stop);
        on(banner, 'mouseleave', start);
        start();
    }

    /* ===== 6. 校园新闻渲染 + 分页 ===== */
    var newsState = { page: 1, size: 6, data: [] };

    function renderNews() {
        var grid = $('#newsGrid');
        var pager = $('#newsPager');
        var data = newsState.data;
        var size = newsState.size;
        var totalPages = Math.max(1, Math.ceil(data.length / size));
        if (newsState.page > totalPages) newsState.page = totalPages;

        var start = (newsState.page - 1) * size;
        var slice = data.slice(start, start + size);

        grid.innerHTML = slice.map(function (n) {
            return '<article class="news-card animate-in" data-id="' + n.id + '">' +
                '<div class="pic">' +
                '<img src="xz/' + n.img + '" alt="' + escapeHTML(n.title) + '" onerror="this.style.background=\'#eef2f7\';this.removeAttribute(\'src\')">' +
                '</div>' +
                '<div class="con">' +
                '<div class="tit">' + escapeHTML(n.title) + '</div>' +
                '<div class="intro">' + escapeHTML(n.intro) + '</div>' +
                '</div>' +
                '</article>';
        }).join('');

        // 卡片点击查看详情 (模拟)
        $all('.news-card', grid).forEach(function (card) {
            on(card, 'click', function () {
                var id = card.getAttribute('data-id');
                var item = data.filter(function (d) { return String(d.id) === id; })[0];
                if (item) {
                    alert('【校园新闻】\n标题：' + item.title + '\n日期：' + item.date + '\n\n' + item.intro);
                }
            });
        });

        // 渲染分页
        renderPager(pager, totalPages, newsState.page, function (p) {
            newsState.page = p;
            renderNews();
            // 平滑滚动到新闻区顶部
            var top = $('#xyxw').getBoundingClientRect().top + window.pageYOffset - 100;
            window.scrollTo({ top: top, behavior: 'smooth' });
        });
    }

    function renderPager(box, totalPages, current, cb) {
        var html = '';
        html += '<a data-p="' + (current - 1) + '" class="' + (current === 1 ? 'disabled' : '') + '">上一页</a>';
        for (var p = 1; p <= totalPages; p++) {
            if (p === current) {
                html += '<span class="active">' + p + '</span>';
            } else if (Math.abs(p - current) <= 2 || p === 1 || p === totalPages) {
                html += '<a data-p="' + p + '">' + p + '</a>';
            } else if (Math.abs(p - current) === 3) {
                html += '<span class="disabled">…</span>';
            }
        }
        html += '<a data-p="' + (current + 1) + '" class="' + (current === totalPages ? 'disabled' : '') + '">下一页</a>';
        box.innerHTML = html;
        $all('a', box).forEach(function (a) {
            if (a.classList.contains('disabled')) return;
            on(a, 'click', function () {
                cb(parseInt(a.getAttribute('data-p'), 10));
            });
        });
    }

    /* ===== 7. 通知公告渲染 ===== */
    function renderNotice(data) {
        var box = $('#noticeList');
        box.innerHTML = data.map(function (n) {
            return '<li data-id="' + n.id + '">' +
                '<div class="con">' +
                '<div class="date"><span class="dd">' + n.dd + '</span><span class="ym">' + n.ym + '</span></div>' +
                '<div class="info">' +
                '<div class="tit">' + escapeHTML(n.title) + '</div>' +
                '<div class="intro">' + escapeHTML(n.intro) + '</div>' +
                '</div>' +
                '</div>' +
                '</li>';
        }).join('');
        $all('li', box).forEach(function (li) {
            on(li, 'click', function () {
                var id = li.getAttribute('data-id');
                var item = data.filter(function (d) { return String(d.id) === id; })[0];
                if (item) {
                    alert('【通知公告】\n' + item.title + '\n日期：' + item.date + '\n\n' + item.intro);
                }
            });
        });
    }

    /* ===== 8. 媒体聚焦渲染 ===== */
    function renderMedia(data) {
        var box = $('#mediaGrid');
        box.innerHTML = data.map(function (m) {
            return '<div class="media-card" data-id="' + m.id + '">' +
                '<div class="pic"><img src="xz/' + m.img + '" alt="' + escapeHTML(m.title) + '" onerror="this.style.background=\'#eef2f7\';this.removeAttribute(\'src\')"></div>' +
                '<div class="con">' +
                '<div class="source">' + escapeHTML(m.source || '') + '</div>' +
                '<div class="tit">' + escapeHTML(m.title) + '</div>' +
                '</div>' +
                '</div>';
        }).join('');
        $all('.media-card', box).forEach(function (card) {
            on(card, 'click', function () {
                var id = card.getAttribute('data-id');
                var item = data.filter(function (d) { return String(d.id) === id; })[0];
                if (item) alert('【' + item.source + '】\n' + item.title);
            });
        });
    }

    /* ===== 9. 友情链接渲染 ===== */
    function renderLinks(college, service) {
        $('#collegeLinks').innerHTML = college.map(function (n) {
            return '<a href="#' + encodeURIComponent(n) + '">' + escapeHTML(n) + '</a>';
        }).join('');
        $('#serviceLinks').innerHTML = service.map(function (n) {
            return '<a href="#' + encodeURIComponent(n) + '">' + escapeHTML(n) + '</a>';
        }).join('');
    }

    /* ===== 10. 搜索功能 ===== */
    function initSearch(data) {
        var trigger = $('#search-trigger');
        var modal = $('#searchModal');
        var close = $('#searchClose');
        var form = $('#searchForm');
        var input = $('#searchInput');
        var result = $('#searchResult');

        function open() {
            modal.classList.add('show');
            setTimeout(function () { input.focus(); }, 50);
        }
        function closeFn() {
            modal.classList.remove('show');
            result.innerHTML = '';
            input.value = '';
        }
        on(trigger, 'click', open);
        on(close, 'click', closeFn);
        on(modal, 'click', function (e) { if (e.target === modal) closeFn(); });
        on(document, 'keydown', function (e) {
            if (e.key === 'Escape' && modal.classList.contains('show')) closeFn();
        });

        // 搜索提交
        on(form, 'submit', function (e) {
            e.preventDefault();
            doSearch(input.value.trim());
        });

        function doSearch(kw) {
            if (!kw) { result.innerHTML = ''; return; }
            var lower = kw.toLowerCase();
            var newsHit = data.news.filter(function (n) {
                return n.title.toLowerCase().indexOf(lower) > -1 || n.intro.toLowerCase().indexOf(lower) > -1;
            });
            var noticeHit = data.notice.filter(function (n) {
                return n.title.toLowerCase().indexOf(lower) > -1 || n.intro.toLowerCase().indexOf(lower) > -1;
            });
            var total = newsHit.length + noticeHit.length;
            if (total === 0) {
                result.innerHTML = '<div class="empty">未找到与「' + escapeHTML(kw) + '」相关的内容</div>';
                return;
            }
            var html = '<div style="margin-bottom:8px;color:#888;font-size:13px;">共找到 ' + total + ' 条结果</div>';
            newsHit.slice(0, 5).forEach(function (n) {
                html += '<div class="res-item"><span class="res-date">' + n.date + '</span><span class="res-tag">新闻</span><span class="res-title">' + highlight(n.title, kw) + '</span><div class="res-intro">' + highlight(n.intro, kw) + '</div></div>';
            });
            noticeHit.slice(0, 5).forEach(function (n) {
                html += '<div class="res-item notice"><span class="res-date">' + n.date + '</span><span class="res-tag">通知</span><span class="res-title">' + highlight(n.title, kw) + '</span><div class="res-intro">' + highlight(n.intro, kw) + '</div></div>';
            });
            result.innerHTML = html;
        }

        function highlight(text, kw) {
            var esc = escapeHTML(text);
            var re = new RegExp('(' + kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
            return esc.replace(re, '<span style="color:#1d6cd4;font-weight:bold;background:#eef4ff;">$1</span>');
        }
    }

    /* ===== 11. 元素入场动画 ===== */
    function initReveal() {
        var els = $all('.row-group, .box-group');
        if (!('IntersectionObserver' in window)) return;
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (e.isIntersecting) {
                    e.target.classList.add('animate-in');
                    io.unobserve(e.target);
                }
            });
        }, { threshold: 0.1 });
        els.forEach(function (el) { io.observe(el); });
    }

    /* ===== 13. 平滑锚点滚动 ===== */
    function initSmoothAnchor() {
        $all('a[href^="#"]').forEach(function (a) {
            on(a, 'click', function (e) {
                var href = a.getAttribute('href');
                if (href === '#' || href === 'javascript:;') return;
                var target = document.getElementById(href.slice(1));
                if (!target) {
                    // 锚点是中文板块名时，尝试匹配 id
                    var match = $all('[id]').filter(function (el) { return el.textContent.indexOf(href.slice(1)) === 0; });
                    if (match.length) target = match[0];
                }
                if (target) {
                    e.preventDefault();
                    var top = target.getBoundingClientRect().top + window.pageYOffset - 80;
                    window.scrollTo({ top: top, behavior: 'smooth' });
                }
            });
        });
    }

    /* ===== 启动 ===== */
    document.addEventListener('DOMContentLoaded', function () {
        // 先用兜底数据立即渲染，避免页面空白
        var fallback = window.SITE_DATA;
        if (fallback) {
            newsState.data = fallback.news.slice();
            renderNews();
            renderNotice(fallback.notice);
            renderMedia(fallback.media);
            renderLinks(fallback.collegeLinks, fallback.serviceLinks);
        }

        // 再通过 Ajax 拉取最新数据 (若成功则覆盖)
        loadData().then(function (data) {
            newsState.data = data.news.slice();
            newsState.page = 1;
            renderNews();
            renderNotice(data.notice);
            renderMedia(data.media);
            renderLinks(data.collegeLinks, data.serviceLinks);

            // 搜索使用同一份数据
            initSearch(data);
        });

        // 其余模块 (不依赖异步数据)
        initNav();
        initBanner();
        initScrollSpy();
        initReveal();
        initSmoothAnchor();

        // "查看更多" 滚动到对应区块
        $all('.box-hd .more').forEach(function (a) {
            on(a, 'click', function () {
                var type = a.getAttribute('data-load');
                var targetId = type === 'news' ? 'xyxw' : (type === 'notice' ? 'tzgg' : 'mtjj');
                var el = document.getElementById(targetId);
                if (el) {
                    var top = el.getBoundingClientRect().top + window.pageYOffset - 80;
                    window.scrollTo({ top: top, behavior: 'smooth' });
                }
            });
        });
    });
})();
