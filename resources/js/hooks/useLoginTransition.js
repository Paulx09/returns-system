import { useEffect, useRef, useState } from 'react';
import { router } from '@inertiajs/react';

export const LOGIN_SWITCH_DELAY_MS = 1500;

export function useLoginTransition(delayMs = LOGIN_SWITCH_DELAY_MS) {
    const [isVisible, setIsVisible] = useState(false);
    const [isTransitioning, setIsTransitioning] = useState(false);
    const timerRef = useRef(null);

    useEffect(() => {
        const frameId = requestAnimationFrame(() => {
            setIsVisible(true);
        });

        return () => {
            cancelAnimationFrame(frameId);
            if (timerRef.current) {
                clearTimeout(timerRef.current);
            }
        };
    }, []);

    const navigateWithTransition = (event, targetUrl) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
            return;
        }

        event.preventDefault();

        if (isTransitioning) {
            return;
        }

        setIsTransitioning(true);
        setIsVisible(false);

        timerRef.current = setTimeout(() => {
            router.visit(targetUrl);
        }, delayMs);
    };

    const transitionClass = `transition-all duration-500 ease-in-out ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'
    }`;

    return {
        isVisible,
        isTransitioning,
        transitionClass,
        navigateWithTransition,
    };
}
