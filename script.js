document.addEventListener('DOMContentLoaded', () => {
    
    // 1. Extended Pinned Scroll & 240FPS LERP Animation for Hero Section
    const header = document.getElementById('header');
    const heroWrapper = document.getElementById('hero');
    const heroSection = document.querySelector('.hero-section');
    const heroBg = document.querySelector('.hero-bg');
    const heroContent = document.querySelector('.hero-content');
    const heroOverlay = document.querySelector('.hero-overlay');

    let targetScrollY = window.scrollY;
    let currentScrollY = window.scrollY;
    let heroRafId = null;
    let lastHeroTime = 0;

    function renderHeroFrame(now) {
        if (!lastHeroTime) lastHeroTime = now;
        const dt = Math.min((now - lastHeroTime) / 1000, 0.05);
        lastHeroTime = now;

        targetScrollY = window.scrollY;
        const delta = targetScrollY - currentScrollY;
        const smoothFactor = 1 - Math.exp(-14 * dt);
        currentScrollY = Math.abs(delta) < 0.15 ? targetScrollY : currentScrollY + delta * smoothFactor;

        if (header) {
            header.classList.toggle('scrolled', currentScrollY > 50);
        }

        if (heroWrapper && heroSection) {
            const wrapperHeight = heroWrapper.offsetHeight - window.innerHeight;
            if (wrapperHeight > 0 && currentScrollY <= heroWrapper.offsetHeight + 80) {
                const rawProgress = Math.min(1, Math.max(0, currentScrollY / wrapperHeight));
                const isMobile = window.innerWidth <= 768;
                const isTablet = window.innerWidth <= 1199;
                const panProgress = Math.min(1, rawProgress / 0.7);

                const maxBgTranslate = isMobile ? 35 : (isTablet ? 65 : 160);
                const maxBgScale = isMobile ? 0.08 : (isTablet ? 0.14 : 0.22);
                const maxContentTranslate = isMobile ? 35 : (isTablet ? 60 : 95);

                if (heroBg) {
                    const bgScale = 1 + panProgress * maxBgScale;
                    const bgTranslateY = panProgress * maxBgTranslate;
                    heroBg.style.transform = `translate3d(0, ${bgTranslateY.toFixed(2)}px, 0) scale(${bgScale.toFixed(4)})`;
                }

                if (heroContent) {
                    const contentOpacity = Math.max(0, 1 - panProgress * 1.15);
                    const contentTranslateY = -panProgress * maxContentTranslate;
                    heroContent.style.opacity = contentOpacity.toFixed(4);
                    heroContent.style.transform = `translate3d(0, ${contentTranslateY.toFixed(2)}px, 0)`;
                }

                if (heroOverlay) {
                    const overlayOpacity = Math.min(0.85, 0.4 + panProgress * 0.45);
                    heroOverlay.style.opacity = overlayOpacity.toFixed(4);
                }

                heroSection.style.opacity = '1';
            }
        }

        if (Math.abs(targetScrollY - currentScrollY) > 0.15) {
            heroRafId = requestAnimationFrame(renderHeroFrame);
        } else {
            heroRafId = null;
            lastHeroTime = 0;
        }
    }

    function scheduleHeroFrame() {
        if (!heroRafId) {
            lastHeroTime = 0;
            heroRafId = requestAnimationFrame(renderHeroFrame);
        }
    }

    window.addEventListener('scroll', scheduleHeroFrame, { passive: true });
    window.addEventListener('resize', scheduleHeroFrame, { passive: true });
    renderHeroFrame(performance.now());

    // 2. Mobile menu toggle (with ARIA & Escape support)
    const mobileMenuToggle = document.getElementById('mobileMenuToggle');
    const mainNav = document.querySelector('.main-nav');

    function setMobileMenuState(open) {
        if (!mobileMenuToggle || !mainNav) return;
        mainNav.classList.toggle('active', open);
        mobileMenuToggle.classList.toggle('open', open);
        mobileMenuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        document.body.classList.toggle('mobile-nav-open', open);
    }

    if (mobileMenuToggle && mainNav) {
        mobileMenuToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            setMobileMenuState(!mainNav.classList.contains('active'));
        });

        document.querySelectorAll('.main-nav a').forEach(link => {
            link.addEventListener('click', () => setMobileMenuState(false));
        });

        document.addEventListener('click', (e) => {
            if (mainNav.classList.contains('active') && !mainNav.contains(e.target) && !mobileMenuToggle.contains(e.target)) {
                setMobileMenuState(false);
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && mainNav.classList.contains('active')) {
                setMobileMenuState(false);
                mobileMenuToggle.focus();
            }
        });
    }

    // 3. High-FPS GPU-Composited Per-Section Entrance Choreography
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const revealSections = document.querySelectorAll('.reveal-section');

    function revealVisibleSectionsFallback() {
        revealSections.forEach(section => {
            if (!section.classList.contains('visible')) {
                const rect = section.getBoundingClientRect();
                if (rect.top < window.innerHeight + 60) {
                    section.classList.add('visible');
                }
            }
        });
    }

    if (!motionQuery.matches && 'IntersectionObserver' in window && revealSections.length > 0) {
        document.documentElement.classList.add('js-reveal-ready');
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    requestAnimationFrame(() => {
                        entry.target.classList.add('visible');
                    });
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.08, rootMargin: '0px 0px -32px 0px' });

        revealSections.forEach(section => {
            const rect = section.getBoundingClientRect();
            if (rect.top < window.innerHeight * 0.92) {
                section.classList.add('visible');
            } else {
                observer.observe(section);
            }
        });

        // Anchor click / fast scroll safety check
        window.addEventListener('hashchange', () => setTimeout(revealVisibleSectionsFallback, 120), { passive: true });
        window.addEventListener('scroll', revealVisibleSectionsFallback, { passive: true });
    } else {
        revealSections.forEach(section => section.classList.add('visible'));
    }

    // 4. Horizontal Gallery Slider & Carousel
    const galleryTrack = document.getElementById('galleryTrack');
    const galleryPrev = document.getElementById('galleryPrev');
    const galleryNext = document.getElementById('galleryNext');
    const galleryDots = document.getElementById('galleryDots');
    const slides = document.querySelectorAll('.gallery-slide');

    if (galleryTrack && slides.length > 0) {
        let currentIndex = 0;

        function getSlidesPerView() {
            if (window.innerWidth >= 1024) return 3;
            if (window.innerWidth >= 640) return 2;
            return 1;
        }

        function getMaxIndex() {
            return Math.max(0, slides.length - getSlidesPerView());
        }

        function createDots() {
            if (!galleryDots) return;
            galleryDots.innerHTML = '';
            const maxIndex = getMaxIndex();
            
            for (let i = 0; i <= maxIndex; i++) {
                const dot = document.createElement('button');
                dot.className = `slider-dot ${i === currentIndex ? 'active' : ''}`;
                dot.setAttribute('aria-label', `Ir para slide ${i + 1}`);
                dot.addEventListener('click', () => goToSlide(i));
                galleryDots.appendChild(dot);
            }
        }

        function updateSlider() {
            const maxIndex = getMaxIndex();
            if (currentIndex > maxIndex) currentIndex = maxIndex;
            if (currentIndex < 0) currentIndex = 0;

            let offset = 0;
            if (slides.length > 1 && currentIndex > 0 && slides[currentIndex]) {
                offset = slides[currentIndex].offsetLeft - slides[0].offsetLeft;
            }

            galleryTrack.style.transform = `translate3d(-${offset}px, 0, 0)`;

            if (galleryPrev) galleryPrev.disabled = currentIndex === 0;
            if (galleryNext) galleryNext.disabled = currentIndex >= maxIndex;

            // Update Dots
            const dots = document.querySelectorAll('.slider-dot');
            dots.forEach((dot, idx) => {
                if (idx === currentIndex) {
                    dot.classList.add('active');
                } else {
                    dot.classList.remove('active');
                }
            });
        }

        function goToSlide(index) {
            currentIndex = index;
            updateSlider();
        }

        if (galleryPrev) {
            galleryPrev.addEventListener('click', () => {
                if (currentIndex > 0) {
                    currentIndex--;
                    updateSlider();
                }
            });
        }

        if (galleryNext) {
            galleryNext.addEventListener('click', () => {
                if (currentIndex < getMaxIndex()) {
                    currentIndex++;
                    updateSlider();
                }
            });
        }

        // Touch Swipe Handling for Mobile & Tablets
        let startX = 0;
        let isSwiping = false;

        galleryTrack.addEventListener('touchstart', (e) => {
            startX = e.touches[0].clientX;
            isSwiping = true;
        }, { passive: true });

        galleryTrack.addEventListener('touchmove', (e) => {
            if (!isSwiping) return;
        }, { passive: true });

        galleryTrack.addEventListener('touchend', (e) => {
            if (!isSwiping) return;
            const endX = e.changedTouches[0].clientX;
            const diffX = startX - endX;

            if (Math.abs(diffX) > 40) {
                if (diffX > 0 && currentIndex < getMaxIndex()) {
                    currentIndex++;
                } else if (diffX < 0 && currentIndex > 0) {
                    currentIndex--;
                }
                updateSlider();
            }
            isSwiping = false;
        });

        // Initialize Slider & Event Listeners
        createDots();
        updateSlider();

        window.addEventListener('resize', () => {
            createDots();
            updateSlider();
        });
    }

    // 5. FAQ Accordion
    const accordionItems = document.querySelectorAll('.accordion-item');

    accordionItems.forEach((item, idx) => {
        const accHeader = item.querySelector('.accordion-header');
        if (!accHeader) return;
        accHeader.setAttribute('aria-expanded', idx === 0 ? 'true' : 'false');

        accHeader.addEventListener('click', () => {
            const isActive = item.classList.contains('active');

            accordionItems.forEach(otherItem => {
                otherItem.classList.remove('active');
                const btn = otherItem.querySelector('.accordion-header');
                if (btn) btn.setAttribute('aria-expanded', 'false');
            });

            if (!isActive) {
                item.classList.add('active');
                accHeader.setAttribute('aria-expanded', 'true');
            }
        });
    });

    if (accordionItems.length > 0) {
        accordionItems[0].classList.add('active');
    }

    // 6. Booking Form & Mandatory WhatsApp Pop-Up Modal
    const bookingForm = document.getElementById('bookingForm');
    const successModal = document.getElementById('successModal');
    const modalWaBtn = document.getElementById('modalWaBtn');
    const modalSummary = document.getElementById('modalSummary');
    const userCep = document.getElementById('userCep');
    const userAddress = document.getElementById('userAddress');
    const whatsappLocationCheck = document.getElementById('whatsappLocationCheck');
    const bookingType = document.getElementById('bookingType');
    const locationGroup = document.getElementById('locationGroup');
    const option2AddressWrap = document.getElementById('option2AddressWrap');
    const eventMiniMapCol = document.getElementById('eventMiniMapCol');
    const bookingInfoCol = document.getElementById('bookingInfoCol');

    const TATTOO_WHATSAPP_NUMBER = '558586981745';

    // Dynamic View Toggle for Option 1 vs Option 2
    function updateBookingView() {
        if (!bookingType) return;
        const val = bookingType.value;
        if (val === 'option2') {
            // Opção 2: Tattoo Flash para Eventos / No Seu Local
            if (locationGroup) locationGroup.style.display = 'none';
            if (option2AddressWrap) option2AddressWrap.style.display = 'block';
            if (eventMiniMapCol) eventMiniMapCol.style.display = 'block';
            if (bookingInfoCol) bookingInfoCol.style.display = 'none';
        } else {
            // Opção 1 (PADRÃO): Agendar Horário para Tatuar (Estúdio)
            if (locationGroup) locationGroup.style.display = 'block';
            if (option2AddressWrap) option2AddressWrap.style.display = 'none';
            if (eventMiniMapCol) eventMiniMapCol.style.display = 'none';
            if (bookingInfoCol) bookingInfoCol.style.display = 'block';
        }
    }

    if (bookingType) {
        bookingType.addEventListener('change', updateBookingView);
        updateBookingView(); // Ensure Option 1 is pre-selected and rendered by default
    }

    const googleMapIframe = document.getElementById('googleMapIframe');
    const userNumber = document.getElementById('userNumber');
    let mapUpdateTimer = null;

    // Live Map Update Function (Pinpoint exact address dynamically on Option 2)
    function updateLiveMap() {
        if (!googleMapIframe) return;
        const cep = userCep ? userCep.value.trim() : '';
        const address = userAddress ? userAddress.value.trim() : '';
        const number = userNumber ? userNumber.value.trim() : '';

        if (whatsappLocationCheck && whatsappLocationCheck.checked) {
            googleMapIframe.src = `https://maps.google.com/maps?q=Acarau,Amontada,Ceara&t=&z=11&ie=UTF8&iwloc=&output=embed`;
            return;
        }

        let searchQuery = [address, number, cep, 'Ceará, Brasil'].filter(Boolean).join(', ');
        if (!address && !cep) {
            searchQuery = 'Acaraú, Amontada, Ceará';
        }

        googleMapIframe.src = `https://maps.google.com/maps?q=${encodeURIComponent(searchQuery)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
    }

    function scheduleMapUpdate() {
        clearTimeout(mapUpdateTimer);
        mapUpdateTimer = setTimeout(updateLiveMap, 500); // 500ms debounce
    }

    if (userAddress) userAddress.addEventListener('input', scheduleMapUpdate);
    if (userNumber) userNumber.addEventListener('input', scheduleMapUpdate);

    // ViaCEP API Brazil Auto Lookup
    if (userCep) {
        userCep.addEventListener('input', (e) => {
            let val = e.target.value.replace(/\D/g, '');
            if (val.length > 5) {
                val = val.substring(0, 5) + '-' + val.substring(5, 8);
            }
            e.target.value = val;
            scheduleMapUpdate();
        });

        userCep.addEventListener('blur', () => {
            const rawCep = userCep.value.replace(/\D/g, '');
            if (rawCep.length === 8) {
                fetch(`https://viacep.com.br/ws/${rawCep}/json/`)
                    .then(res => res.json())
                    .then(data => {
                        if (!data.erro && userAddress) {
                            userAddress.value = `${data.logradouro ? data.logradouro + ', ' : ''}${data.bairro ? data.bairro + ' - ' : ''}${data.localidade}/${data.uf}`;
                            updateLiveMap();
                        }
                    })
                    .catch(() => {});
            }
        });
    }

    if (whatsappLocationCheck) {
        whatsappLocationCheck.addEventListener('change', () => {
            if (whatsappLocationCheck.checked) {
                if (userAddress) userAddress.value = 'Combinar endereço exato pelo WhatsApp';
                if (userNumber) userNumber.value = '';
                if (userCep) userCep.value = '';
            } else {
                if (userAddress) userAddress.value = '';
            }
            updateLiveMap();
        });
    }

    if (bookingForm) {
        bookingForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const name = document.getElementById('fullName').value.trim();
            const isOption2 = bookingType && bookingType.value === 'option2';
            const typeText = isOption2 ? '2ª Opção: Tattoo Flash para Eventos / No Seu Local' : '1ª Opção: Agendar Horário para Tatuar (Estúdio)';
            const locationSelect = document.getElementById('userLocation');
            const studioLocation = locationSelect ? locationSelect.value : 'Acaraú - CE (Estúdio Próprio)';
            
            const cep = userCep ? userCep.value.trim() : '';
            const address = userAddress ? userAddress.value.trim() : '';
            const number = userNumber ? userNumber.value.trim() : '';
            const idea = document.getElementById('tattooIdea').value.trim();
            const dateVal = document.getElementById('preferredDate').value;

            let formattedDate = 'A combinar';
            if (dateVal) {
                const parts = dateVal.split('-');
                if (parts.length === 3) {
                    formattedDate = `${parts[2]}/${parts[1]}/${parts[0]}`;
                }
            }

            let fullEventAddress = [address, number, cep ? `(CEP: ${cep})` : ''].filter(Boolean).join(' - ');
            if (whatsappLocationCheck && whatsappLocationCheck.checked) {
                fullEventAddress = 'Combinar local exato pelo WhatsApp';
            } else if (!fullEventAddress) {
                fullEventAddress = 'Combinar local exato pelo WhatsApp';
            }

            let messageText = '';
            if (isOption2) {
                messageText = 
`🔥 *SOLICITAÇÃO DE EVENTO / TATTOO FLASH — CELO TATTOO* 🔥

👤 *Nome do Responsável:* ${name}
📌 *Modalidade:* 2ª Opção: Tattoo Flash para Eventos / No Seu Local
🏡 *Endereço do Evento:* ${fullEventAddress}
💡 *Detalhes do Evento / Tattoo:* ${idea}
📅 *Data Preferida:* ${formattedDate}`;
            } else {
                messageText = 
`🔥 *SOLICITAÇÃO DE AGENDAMENTO — CELO TATTOO* 🔥

👤 *Nome:* ${name}
📌 *Modalidade:* 1ª Opção: Agendar Horário para Tatuar (Estúdio)
📍 *Cidade de Origem (De onde você é):* ${studioLocation}
💡 *Ideia da Tattoo:* ${idea}
📅 *Data Preferida:* ${formattedDate}`;
            }

            const whatsappUrl = `https://api.whatsapp.com/send?phone=${TATTOO_WHATSAPP_NUMBER}&text=${encodeURIComponent(messageText)}`;

            // Populate Modal Summary
            if (isOption2) {
                modalSummary.innerHTML = `
                    <div><strong>Cliente:</strong> ${name}</div>
                    <div><strong>Modalidade:</strong> Tattoo Flash em Evento</div>
                    <div><strong>Endereço:</strong> ${fullEventAddress}</div>
                    <div><strong>Projeto:</strong> ${idea}</div>
                    <div><strong>Data:</strong> ${formattedDate}</div>
                `;
            } else {
                modalSummary.innerHTML = `
                    <div><strong>Cliente:</strong> ${name}</div>
                    <div><strong>Modalidade:</strong> Tatuagem no Estúdio</div>
                    <div><strong>Cidade de Origem:</strong> ${studioLocation}</div>
                    <div><strong>Projeto:</strong> ${idea}</div>
                    <div><strong>Data:</strong> ${formattedDate}</div>
                `;
            }

            modalWaBtn.href = whatsappUrl;

            // Display Mandatory Pop-Up Modal FIRST
            successModal.classList.add('active');

            // Handle Click to open WhatsApp
            modalWaBtn.onclick = () => {
                window.open(whatsappUrl, '_blank');
                successModal.classList.remove('active');
                bookingForm.reset();
                updateBookingView(); // Reset view to Option 1 default
            };
        });
    }

    // 7. Event Video Controls (Click Play, Hide Text on Play, Show Audio Button on Play, Show Play Icon on Pause)
    const eventVideo = document.getElementById('eventVideo');
    const videoPlayBtn = document.getElementById('videoPlayBtn');
    const playText = document.getElementById('playText');
    const videoAudioBtn = document.getElementById('videoAudioBtn');
    const audioIcon = document.getElementById('audioIcon');
    const audioText = document.getElementById('audioText');

    if (eventVideo && videoPlayBtn) {
        eventVideo.muted = true; // Muted by default until user activates audio

        const togglePlay = () => {
            if (eventVideo.paused) {
                eventVideo.play();
                videoPlayBtn.classList.add('playing');
                // Hide "APERTE PARA ASSISTIR" text once played
                if (playText) playText.style.display = 'none';
                // Reveal the "Ativar Som" button in the bottom right after first play
                if (videoAudioBtn) videoAudioBtn.classList.add('show-audio-btn');
            } else {
                eventVideo.pause();
                // When paused, reveal only the central play icon
                videoPlayBtn.classList.remove('playing');
            }
        };

        videoPlayBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            togglePlay();
        });

        eventVideo.addEventListener('click', () => {
            togglePlay();
        });

        eventVideo.addEventListener('ended', () => {
            videoPlayBtn.classList.remove('playing');
        });
    }

    if (videoAudioBtn && eventVideo) {
        videoAudioBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (eventVideo.muted) {
                eventVideo.muted = false;
                audioIcon.className = 'fas fa-volume-up';
                audioText.textContent = 'Som Ligado';
                videoAudioBtn.classList.add('audio-active');
            } else {
                eventVideo.muted = true;
                audioIcon.className = 'fas fa-volume-mute';
                audioText.textContent = 'Ativar Som';
                videoAudioBtn.classList.remove('audio-active');
            }
        });
    }

    // 8. Celo Tattoo — Premium "Agenda Aberta" Pop-Up Modal & Bottom Sheet System
    const celoBookingPopup = document.getElementById('celoBookingPopup');
    const celoBookingBackdrop = document.getElementById('celoBookingBackdrop');
    const celoBookingModal = document.getElementById('celoBookingModal');
    const celoBookingClose = document.getElementById('celoBookingClose');
    const celoBookingWaCta = document.getElementById('celoBookingWaCta');
    const celoBookingGalleryCta = document.getElementById('celoBookingGalleryCta');
    const celoBookingTrigger = document.getElementById('celoBookingTrigger');

    if (celoBookingPopup && celoBookingModal) {
        const STORAGE_KEY = 'celo_booking_popup_last_seen';
        const FREQUENCY_CAP_HOURS = 24;
        const FREQUENCY_CAP_MS = FREQUENCY_CAP_HOURS * 60 * 60 * 1000;

        let hasAutoTriggered = false;
        let isPopupOpen = false;
        let lastFocusedElement = null;

        // Analytics / Event Dispatcher Helper (Non-blocking)
        function trackBookingPopupEvent(eventName, triggerSource) {
            const isMobile = window.innerWidth <= 900;
            const payload = {
                campaign: 'agenda_novembro_amontada',
                professional: 'celo_tattoo',
                trigger: triggerSource || 'unknown',
                device: isMobile ? 'mobile' : 'desktop',
                timestamp: new Date().toISOString()
            };

            try {
                window.dispatchEvent(new CustomEvent(eventName, { detail: payload }));
            } catch (e) {}

            if (Array.isArray(window.dataLayer)) {
                window.dataLayer.push({ event: eventName, ...payload });
            }

            if (typeof window.gtag === 'function') {
                window.gtag('event', eventName, payload);
            }
        }

        // Frequency Cap Helpers
        function isFrequencyCapped() {
            try {
                const storedTime = localStorage.getItem(STORAGE_KEY);
                if (!storedTime) return false;
                const timeDiff = Date.now() - parseInt(storedTime, 10);
                return timeDiff < FREQUENCY_CAP_MS;
            } catch (e) {
                return false;
            }
        }

        function setFrequencyCapTimestamp() {
            try {
                localStorage.setItem(STORAGE_KEY, Date.now().toString());
            } catch (e) {}
        }

        // Helper exposed to QA / dev console
        window.clearCeloPopupCap = function() {
            try {
                localStorage.removeItem(STORAGE_KEY);
                console.log('%c[Celo Tattoo] Frequency cap cleared!', 'color: #D4AF37; font-weight: bold;');
            } catch (e) {}
        };

        // Open Modal Function
        function openBookingPopup(triggerSource) {
            if (isPopupOpen) return;
            isPopupOpen = true;
            lastFocusedElement = document.activeElement;

            celoBookingPopup.style.display = 'flex';
            // Force reflow for smooth CSS transitions
            void celoBookingPopup.offsetWidth;

            celoBookingPopup.classList.add('active');
            celoBookingPopup.setAttribute('aria-hidden', 'false');
            document.body.classList.add('booking-popup-locked');

            trackBookingPopupEvent('booking_popup_view', triggerSource);

            // Focus management: focus close button or first action
            if (celoBookingClose) {
                setTimeout(() => celoBookingClose.focus(), 80);
            }
        }

        // Close Modal Function
        function closeBookingPopup(source) {
            if (!isPopupOpen) return;
            isPopupOpen = false;

            celoBookingPopup.classList.remove('active');
            celoBookingPopup.setAttribute('aria-hidden', 'true');
            document.body.classList.remove('booking-popup-locked');

            setFrequencyCapTimestamp();
            trackBookingPopupEvent('booking_popup_close', source);

            // Show floating reopen badge
            if (celoBookingTrigger) {
                celoBookingTrigger.style.display = 'inline-flex';
            }

            setTimeout(() => {
                if (!isPopupOpen) {
                    celoBookingPopup.style.display = 'none';
                }
            }, 300);

            // Return focus
            if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
                lastFocusedElement.focus();
            }
        }

        // Trigger Controller with Dedup
        function attemptAutoTrigger(triggerSource) {
            if (hasAutoTriggered || isPopupOpen) return;
            if (isFrequencyCapped()) {
                // If frequency capped, show the discreet floating reopen button
                if (celoBookingTrigger) {
                    celoBookingTrigger.style.display = 'inline-flex';
                }
                return;
            }

            hasAutoTriggered = true;
            openBookingPopup(triggerSource);
        }

        // Smart Trigger: only auto-opens 10s after user closes the Christmas notice.
        // If user opens the popup manually first, cancel any pending timer.
        let christmasFollowupTimer = null;

        window.schedulePopupAfterChristmas = function() {
            if (hasAutoTriggered || isPopupOpen || isFrequencyCapped()) return;
            clearTimeout(christmasFollowupTimer);
            christmasFollowupTimer = setTimeout(() => {
                attemptAutoTrigger('christmas_dismiss_10s');
            }, 10000);
        };

        // Always show the discreet floating trigger so user can open anytime
        if (celoBookingTrigger) {
            celoBookingTrigger.style.display = 'inline-flex';
        }

        // Close Event Listeners
        if (celoBookingClose) {
            celoBookingClose.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                closeBookingPopup('close_button');
            });
        }

        if (celoBookingBackdrop) {
            celoBookingBackdrop.addEventListener('click', (e) => {
                e.preventDefault();
                closeBookingPopup('backdrop');
            });
        }

        // Keyboard Navigation (ESC & Focus Trap)
        document.addEventListener('keydown', (e) => {
            if (!isPopupOpen) return;

            if (e.key === 'Escape' || e.key === 'Esc') {
                e.preventDefault();
                closeBookingPopup('esc_key');
                return;
            }

            if (e.key === 'Tab') {
                const focusableSelectors = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
                const focusableElements = Array.from(celoBookingModal.querySelectorAll(focusableSelectors));
                if (focusableElements.length === 0) return;

                const firstElement = focusableElements[0];
                const lastElement = focusableElements[focusableElements.length - 1];

                if (e.shiftKey) {
                    if (document.activeElement === firstElement || document.activeElement === celoBookingPopup) {
                        e.preventDefault();
                        lastElement.focus();
                    }
                } else {
                    if (document.activeElement === lastElement) {
                        e.preventDefault();
                        firstElement.focus();
                    }
                }
            }
        });

        // Floating Reopen Trigger
        if (celoBookingTrigger) {
            // Check if already capped on load, reveal floating trigger
            if (isFrequencyCapped()) {
                celoBookingTrigger.style.display = 'inline-flex';
            }

            celoBookingTrigger.addEventListener('click', (e) => {
                e.preventDefault();
                clearTimeout(christmasFollowupTimer);
                hasAutoTriggered = true;
                setFrequencyCapTimestamp();
                trackBookingPopupEvent('booking_popup_reopen', 'manual');
                openBookingPopup('manual');
            });
        }

        // WhatsApp CTA Click Tracking
        if (celoBookingWaCta) {
            celoBookingWaCta.addEventListener('click', () => {
                trackBookingPopupEvent('booking_whatsapp_click', 'cta_button');
            });
        }

        // Secondary Gallery CTA
        if (celoBookingGalleryCta) {
            celoBookingGalleryCta.addEventListener('click', (e) => {
                e.preventDefault();
                closeBookingPopup('gallery_nav');
                const gallerySection = document.getElementById('gallery');
                if (gallerySection) {
                    setTimeout(() => {
                        gallerySection.scrollIntoView({ behavior: 'smooth' });
                    }, 150);
                }
            });
        }
    }


    // Studio Interactive Showcase & Thumbnail Switcher
    const studioMainImg = document.getElementById('studioMainImg');
    const studioThumbs = document.querySelectorAll('.studio-thumb');

    if (studioMainImg && studioThumbs.length > 0) {
        studioThumbs.forEach(thumb => {
            thumb.addEventListener('click', () => {
                const newSrc = thumb.getAttribute('data-img');
                if (!newSrc || studioMainImg.getAttribute('src') === newSrc) return;

                studioThumbs.forEach(t => t.classList.remove('active'));
                thumb.classList.add('active');

                // Smooth fade transition
                studioMainImg.style.opacity = '0';
                setTimeout(() => {
                    studioMainImg.setAttribute('src', newSrc);
                    studioMainImg.style.opacity = '1';
                }, 200);
            });
        });
    }


    // Studio Video Controller
    const studioExpVideo = document.getElementById('studioExpVideo');
    const studioExpPlayBtn = document.getElementById('studioExpPlayBtn');
    const studioVideoContainer = document.querySelector('.studio-video-container');

    if (studioExpVideo && studioExpPlayBtn && studioVideoContainer) {
        function toggleStudioVideo() {
            if (studioExpVideo.paused) {
                studioExpVideo.play();
                studioVideoContainer.classList.add('playing');
                studioExpPlayBtn.innerHTML = '<i class="fas fa-pause"></i>';
            } else {
                studioExpVideo.pause();
                studioVideoContainer.classList.remove('playing');
                studioExpPlayBtn.innerHTML = '<i class="fas fa-play"></i>';
            }
        }

        studioExpPlayBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleStudioVideo();
        });

        studioExpVideo.addEventListener('click', () => {
            toggleStudioVideo();
        });

        studioExpVideo.addEventListener('ended', () => {
            studioVideoContainer.classList.remove('playing');
            studioExpPlayBtn.innerHTML = '<i class="fas fa-play"></i>';
        });
    }


    // GALLERY LIGHTBOX (ZOOM & ALTA DEFINIÇÃO)
    const galleryLightbox = document.getElementById('galleryLightbox');
    const lightboxImg = document.getElementById('lightboxImg');
    const lightboxTag = document.getElementById('lightboxTag');
    const lightboxCaptionText = document.getElementById('lightboxCaptionText');
    const lightboxClose = document.getElementById('lightboxClose');
    const galleryItems = document.querySelectorAll('.gallery-item');

    if (galleryLightbox && lightboxImg && galleryItems.length > 0) {
        galleryItems.forEach(item => {
            item.addEventListener('click', () => {
                const img = item.querySelector('img');
                const cat = item.querySelector('.gallery-cat');
                const caption = item.querySelector('.gallery-caption');

                if (img) {
                    lightboxImg.setAttribute('src', img.getAttribute('src'));
                    lightboxImg.setAttribute('alt', img.getAttribute('alt') || 'Tatuagem Celo Tattoo');
                    if (lightboxTag && cat) lightboxTag.textContent = cat.textContent;
                    if (lightboxCaptionText && caption) lightboxCaptionText.textContent = caption.textContent;

                    galleryLightbox.classList.add('active');
                    document.body.classList.add('booking-popup-locked');
                }
            });
        });

        function closeLightbox() {
            galleryLightbox.classList.remove('active');
            // If main popup is not open, unlock body
            const celoBookingPopup = document.getElementById('celoBookingPopup');
            if (!celoBookingPopup || !celoBookingPopup.classList.contains('active')) {
                document.body.classList.remove('booking-popup-locked');
            }
        }

        if (lightboxClose) {
            lightboxClose.addEventListener('click', closeLightbox);
        }

        galleryLightbox.addEventListener('click', (e) => {
            if (e.target === galleryLightbox) {
                closeLightbox();
            }
        });

        document.addEventListener('keydown', (e) => {
            if (galleryLightbox.classList.contains('active') && (e.key === 'Escape' || e.key === 'Esc')) {
                closeLightbox();
            }
        });
    }

});

// ==========================================================================
// EFEITO ESPECIAL DE NATAL — FLOCOS CRISTALINOS (OFFSCREEN SPRITES + DELTA-TIME)
// ==========================================================================
(function () {
    const canvas = document.getElementById('christmasSnowCanvas');
    if (!canvas) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reducedMotion.matches) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const DPR = Math.min(window.devicePixelRatio || 1, 2);
    let width = 0;
    let height = 0;
    let flakes = [];
    let animId = null;
    let lastTime = 0;

    // Pre-render 3 crisp crystalline snowflake sprites on offscreen canvases
    function createSnowflakeSprite(variant) {
        const size = 64;
        const off = document.createElement('canvas');
        off.width = size * DPR;
        off.height = size * DPR;
        const octx = off.getContext('2d');
        octx.scale(DPR, DPR);

        const cx = size / 2;
        const cy = size / 2;
        const radius = 22;

        octx.translate(cx, cy);
        octx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
        octx.lineCap = 'round';
        octx.lineJoin = 'round';
        octx.shadowColor = 'rgba(255, 255, 255, 0.35)';
        octx.shadowBlur = 4;

        for (let i = 0; i < 6; i++) {
            octx.save();
            octx.rotate((i * Math.PI) / 3);

            // Main crystal stem
            octx.lineWidth = variant === 0 ? 1.5 : 1.8;
            octx.beginPath();
            octx.moveTo(0, 0);
            octx.lineTo(0, -radius);
            octx.stroke();

            // Outer chevron branches
            octx.lineWidth = 1.25;
            octx.beginPath();
            octx.moveTo(-4.8, -radius * 0.62);
            octx.lineTo(0, -radius * 0.78);
            octx.lineTo(4.8, -radius * 0.62);
            octx.stroke();

            // Inner delicate branches
            if (variant !== 2) {
                octx.lineWidth = 1.1;
                octx.beginPath();
                octx.moveTo(-3.2, -radius * 0.34);
                octx.lineTo(0, -radius * 0.46);
                octx.lineTo(3.2, -radius * 0.34);
                octx.stroke();
            }

            // Tip crystal accent
            if (variant === 1) {
                octx.beginPath();
                octx.arc(0, -radius, 1.3, 0, Math.PI * 2);
                octx.fillStyle = 'rgba(255, 255, 255, 0.9)';
                octx.fill();
            }

            octx.restore();
        }

        // Subtle center hex core
        octx.beginPath();
        octx.arc(0, 0, 1.8, 0, Math.PI * 2);
        octx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        octx.fill();

        return off;
    }

    // Pre-render crisp Candy Cane sprite (classic red & white striped hook)
    function createCandyCaneSprite() {
        const size = 64;
        const off = document.createElement('canvas');
        off.width = size * DPR;
        off.height = size * DPR;
        const octx = off.getContext('2d');
        octx.scale(DPR, DPR);

        octx.lineCap = 'round';
        octx.lineJoin = 'round';

        function traceCane() {
            octx.beginPath();
            octx.moveTo(38, 52);
            octx.lineTo(38, 22);
            octx.arc(28, 22, 10, 0, Math.PI, true);
        }

        octx.strokeStyle = '#FFFFFF';
        octx.lineWidth = 7.5;
        traceCane();
        octx.stroke();

        octx.save();
        octx.globalCompositeOperation = 'source-atop';
        octx.strokeStyle = '#DC2626';
        octx.lineWidth = 4;
        for (let y = -10; y < 70; y += 11) {
            octx.beginPath();
            octx.moveTo(10, y);
            octx.lineTo(54, y + 14);
            octx.stroke();
        }
        octx.restore();

        octx.strokeStyle = 'rgba(255,255,255,0.45)';
        octx.lineWidth = 1.5;
        traceCane();
        octx.stroke();

        return off;
    }

    const candySprite = createCandyCaneSprite();
    const sprites = [
        createSnowflakeSprite(0),
        createSnowflakeSprite(1),
        createSnowflakeSprite(2)
    ];

    function resize() {
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.floor(width * DPR);
        canvas.height = Math.floor(height * DPR);
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

        const targetCount = width < 768 ? 16 : 30;
        if (flakes.length === 0) {
            for (let i = 0; i < targetCount; i++) {
                flakes.push(createFlake(true));
            }
        } else if (flakes.length > targetCount) {
            flakes.length = targetCount;
        } else {
            while (flakes.length < targetCount) {
                flakes.push(createFlake(true));
            }
        }
    }

    function createFlake(randomY) {
        const depth = Math.random();
        const isCandy = Math.random() < 0.22;
        const size = isCandy ? (16 + depth * 10) : (9 + depth * 11);
        return {
            sprite: isCandy ? candySprite : sprites[Math.floor(Math.random() * sprites.length)],
            x: Math.random() * width,
            y: randomY ? Math.random() * height : -size - 10,
            size,
            speedY: 22 + depth * 34,
            speedX: (Math.random() - 0.5) * 12,
            opacity: isCandy ? (0.45 + depth * 0.35) : (0.24 + depth * 0.42),
            sway: Math.random() * Math.PI * 2,
            swaySpeed: 0.8 + Math.random() * 0.9,
            swayAmp: 8 + depth * 10,
            angle: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 0.45
        };
    }

    function draw(now) {
        if (document.hidden) {
            animId = null;
            lastTime = 0;
            return;
        }

        if (!lastTime) lastTime = now;
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;

        ctx.clearRect(0, 0, width, height);

        for (let i = 0; i < flakes.length; i++) {
            const f = flakes[i];
            f.sway += f.swaySpeed * dt;
            f.x += (f.speedX + Math.sin(f.sway) * f.swayAmp) * dt;
            f.y += f.speedY * dt;
            f.angle += f.spin * dt;

            if (f.y > height + f.size) {
                flakes[i] = createFlake(false);
                continue;
            }
            if (f.x > width + f.size) f.x = -f.size;
            else if (f.x < -f.size) f.x = width + f.size;

            const half = f.size * 0.5;
            ctx.save();
            ctx.globalAlpha = f.opacity;
            ctx.translate(f.x, f.y);
            ctx.rotate(f.angle);
            ctx.drawImage(f.sprite, -half, -half, f.size, f.size);
            ctx.restore();
        }

        animId = requestAnimationFrame(draw);
    }

    resize();
    animId = requestAnimationFrame(draw);
    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && !reducedMotion.matches && !animId) {
            lastTime = 0;
            animId = requestAnimationFrame(draw);
        }
    });
    reducedMotion.addEventListener('change', (e) => {
        if (e.matches && animId) {
            cancelAnimationFrame(animId);
            animId = null;
            ctx.clearRect(0, 0, width, height);
        } else if (!e.matches && !animId) {
            lastTime = 0;
            animId = requestAnimationFrame(draw);
        }
    });
})();

// Pop-up Especial de Natal (aparece após 2.5s)
(function () {
    const popup = document.getElementById('christmasPopup');
    const closeBtn = document.getElementById('christmasPillClose');
    const dismissBtn = document.getElementById('christmasPopupDismiss');
    const backdrop = document.getElementById('christmasPopupBackdrop');
    if (!popup) return;

    function openChristmasPopup() {
        popup.style.display = 'flex';
        void popup.offsetWidth;
        popup.classList.remove('hidden');
        popup.setAttribute('aria-hidden', 'false');
    }

    function closeChristmasPopup() {
        popup.classList.add('hidden');
        popup.setAttribute('aria-hidden', 'true');
        setTimeout(() => { popup.style.display = 'none'; }, 280);
        if (typeof window.schedulePopupAfterChristmas === 'function') {
            window.schedulePopupAfterChristmas();
        }
    }

    setTimeout(openChristmasPopup, 2500);

    if (closeBtn) closeBtn.addEventListener('click', closeChristmasPopup);
    if (dismissBtn) dismissBtn.addEventListener('click', closeChristmasPopup);
    if (backdrop) backdrop.addEventListener('click', closeChristmasPopup);

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && popup.style.display !== 'none' && !popup.classList.contains('hidden')) {
            closeChristmasPopup();
        }
    });
})();
