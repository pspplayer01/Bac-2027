import {
  Bell,
  BellOff,
  BookOpen,
  Calculator,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FileText,
  Home,
  Layers,
  Monitor,
  Moon,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import type { ColorMode, NavModule, ThemeId } from '../types';
import { isPixelTheme } from '../utils/storage';
import type { ProgressSubTab } from '../views/ProgressCenterView';
import { ThemeThumbnailPreview } from './LivingLandscape';

interface FloatingSidebarProps {
  activeModule: NavModule;
  activeNotifSubTab: ProgressSubTab;
  unreadCount: number;
  totalAlertsCount: number;
  theme: ThemeId;
  colorMode: ColorMode;
  customWallpapers?: Partial<Record<ThemeId, string>>;
  collapsed: boolean;
  mobileOpen: boolean;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
  onSelectModule: (mod: NavModule) => void;
  onOpenNotesVault: () => void;
  onOpenNotifications: () => void;
  onClearAllNotifications: () => void;
  onOpenDeskMode: () => void;
  onChangeTheme: (theme: ThemeId) => void;
  onChangeColorMode: (mode: ColorMode) => void;
  onOpenSettings: () => void;
}

type SidebarItemId =
  | 'dashboard'
  | 'curriculum'
  | 'training'
  | 'flashcards'
  | 'notes'
  | 'simulator'
  | 'notifications';

const ITEMS: { id: SidebarItemId; label: string; icon: typeof Home }[] = [
  { id: 'dashboard', label: 'الرئيسية', icon: Home },
  { id: 'curriculum', label: 'متتبع الدروس', icon: BookOpen },
  { id: 'training', label: 'التدريب والأخطاء', icon: ClipboardCheck },
  { id: 'flashcards', label: 'البطاقات الذكية', icon: Layers },
  { id: 'notes', label: 'الملاحظات', icon: FileText },
  { id: 'simulator', label: 'محاكي المعدلات', icon: Calculator },
  { id: 'notifications', label: 'التقدم والتنبيهات', icon: Bell },
];

const THEME_OPTIONS: { id: ThemeId; title: string }[] = [
  { id: 'pastel', title: 'باستيل' },
  { id: 'ghibli', title: 'غيبلي' },
  { id: '8bit', title: 'بكسل' },
  { id: 'fuji8bit', title: 'فوجي بكسل' },
];

export function FloatingSidebar({
  activeModule,
  activeNotifSubTab,
  unreadCount,
  totalAlertsCount,
  theme,
  colorMode,
  customWallpapers,
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onCloseMobile,
  onSelectModule,
  onOpenNotesVault,
  onOpenNotifications,
  onClearAllNotifications,
  onOpenDeskMode,
  onChangeTheme,
  onChangeColorMode,
  onOpenSettings,
}: FloatingSidebarProps) {
  const isDark = colorMode === 'dark' || isPixelTheme(theme);

  const isItemActive = (id: SidebarItemId): boolean => {
    if (id === 'notes') return activeModule === 'notifications' && activeNotifSubTab === 'notes';
    if (id === 'notifications') return activeModule === 'notifications' && activeNotifSubTab !== 'notes';
    return activeModule === id;
  };

  const handleClick = (id: SidebarItemId) => {
    onCloseMobile();
    if (id === 'notes') {
      onOpenNotesVault();
      return;
    }
    if (id === 'notifications') {
      onOpenNotifications();
      return;
    }
    onSelectModule(id);
  };

  const renderSidebarBody = (isMobileDrawer: boolean) => {
    const isCollapsed = !isMobileDrawer && collapsed;
    return (
      <div className="flex flex-col h-full justify-between gap-4 overflow-y-auto no-scrollbar">
        {/* ==================== 1. Primary Navigation ==================== */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1 pb-0.5">
            {!isCollapsed && (
              <span className="text-[11px] font-bold text-[var(--text-muted)] tracking-wide">
                القائمة الرئيسية
              </span>
            )}
            {isMobileDrawer ? (
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="إغلاق القائمة"
                className="w-9 h-9 med-pill bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onToggleCollapse}
                title={isCollapsed ? 'توسيع القائمة' : 'طي القائمة'}
                aria-label={isCollapsed ? 'توسيع القائمة الجانبية' : 'طي القائمة الجانبية'}
                className="w-8 h-8 med-pill bg-[var(--bg-subtle)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] inline-flex items-center justify-center cursor-pointer"
                style={{
                  marginInlineStart: isCollapsed ? 'auto' : undefined,
                  marginInlineEnd: isCollapsed ? 'auto' : 0,
                }}
              >
                {isCollapsed ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </button>
            )}
          </div>

          <nav aria-label="التنقل الرئيسي" className="space-y-1">
            {ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isItemActive(item.id);
              const showBadge = item.id === 'notifications' && unreadCount > 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleClick(item.id)}
                  title={isCollapsed ? item.label : undefined}
                  aria-current={active ? 'page' : undefined}
                  className={`relative w-full min-h-[46px] flex items-center gap-3 transition-all cursor-pointer ${
                    isCollapsed ? 'justify-center px-0' : 'px-3.5'
                  } ${
                    active
                      ? 'nav-pill-active font-extrabold'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] font-bold'
                  }`}
                  style={{ borderRadius: 'var(--radius-inner)' }}
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  {!isCollapsed && (
                    <span className="text-[13.5px] whitespace-nowrap flex-1 text-right">
                      {item.label}
                    </span>
                  )}
                  {showBadge && (
                    <span
                      dir="ltr"
                      className={`tabular-nums inline-flex items-center justify-center font-extrabold text-[10.5px] leading-none text-white shrink-0 ${
                        isCollapsed
                          ? 'absolute top-1 left-1.5 min-w-[18px] h-[18px] px-1 rounded-full'
                          : 'min-w-[22px] h-[20px] px-1.5 rounded-full'
                      }`}
                      style={{
                        background: 'linear-gradient(135deg, #fb7185 0%, #ef4444 100%)',
                        boxShadow: '0 0 10px rgba(244, 63, 94, 0.55)',
                      }}
                    >
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Subtle Clear-All Notification Button when unread badges exist */}
          {unreadCount > 0 && !isCollapsed && (
            <button
              type="button"
              onClick={onClearAllNotifications}
              title={`مسح شارة ${unreadCount} تنبيه مع بقائها داخل التبويب`}
              className="w-full min-h-[36px] px-3 border border-[var(--border-color)] bg-[var(--bg-subtle)] hover:border-[var(--accent)] text-[11.5px] font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              style={{ borderRadius: 'var(--radius-inner)' }}
            >
              <BellOff className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
              <span>مسح الإشعارات ({unreadCount})</span>
            </button>
          )}
          {unreadCount > 0 && isCollapsed && (
            <button
              type="button"
              onClick={onClearAllNotifications}
              title={`مسح الإشعارات (${unreadCount})`}
              aria-label="مسح جميع الإشعارات"
              className="w-full min-h-[38px] border border-[var(--border-color)] bg-[var(--bg-subtle)] hover:border-[var(--accent)] text-[var(--accent)] inline-flex items-center justify-center cursor-pointer transition-colors"
              style={{ borderRadius: 'var(--radius-inner)' }}
            >
              <BellOff className="w-4 h-4" />
            </button>
          )}
          {unreadCount === 0 && totalAlertsCount > 0 && !isCollapsed && (
            <p className="text-[10.5px] font-bold text-[var(--text-muted)] text-center pt-0.5">
              الإشعارات ممسوحة • محفوظة في التبويب
            </p>
          )}
        </div>

        {/* ==================== 2. Ergonomic Quick Controls ==================== */}
        <div className="pt-3 border-t border-[var(--border-color)] space-y-2.5">
          {!isCollapsed && (
            <span className="text-[11px] font-bold text-[var(--text-muted)] tracking-wide block px-1">
              تحكم سريع
            </span>
          )}

          {/* Desk Mode */}
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onOpenDeskMode();
            }}
            title="وضع الطاولة"
            className={`w-full min-h-[44px] border border-[var(--border-color)] bg-[var(--bg-subtle)] hover:border-[var(--accent)] text-[var(--text-primary)] inline-flex items-center gap-2.5 cursor-pointer transition-colors ${
              isCollapsed ? 'justify-center px-0' : 'px-3'
            }`}
            style={{ borderRadius: 'var(--radius-inner)' }}
          >
            <Monitor className="w-[17px] h-[17px] text-[var(--accent)] shrink-0" />
            {!isCollapsed && (
              <span className="text-[13px] font-bold whitespace-nowrap flex-1 text-right">
                وضع الطاولة
              </span>
            )}
          </button>

          {/* Dark / Light Toggle */}
          {!isPixelTheme(theme) && (
            <button
              type="button"
              role="switch"
              aria-checked={isDark}
              aria-label="تبديل الوضع الليلي والفاتح"
              onClick={() => onChangeColorMode(isDark ? 'light' : 'dark')}
              title={isDark ? 'التبديل للوضع الفاتح' : 'التبديل للوضع الليلي'}
              className={`w-full min-h-[44px] border border-[var(--border-color)] bg-[var(--bg-subtle)] hover:border-[var(--border-strong)] text-[var(--text-primary)] inline-flex items-center gap-2.5 cursor-pointer transition-colors ${
                isCollapsed ? 'justify-center px-0' : 'px-3'
              }`}
              style={{ borderRadius: 'var(--radius-inner)' }}
            >
              {isDark ? (
                <Moon className="w-[17px] h-[17px] text-[var(--accent)] shrink-0" />
              ) : (
                <Sun className="w-[17px] h-[17px] text-[var(--amber)] shrink-0" />
              )}
              {!isCollapsed && (
                <>
                  <span className="text-[13px] font-bold flex-1 text-right whitespace-nowrap">
                    {isDark ? 'الوضع الداكن' : 'الوضع الفاتح'}
                  </span>
                  <span
                    className={`relative w-9 h-5 rounded-full shrink-0 transition-colors ${
                      isDark ? 'bg-[var(--accent)]' : 'bg-[var(--border-strong)]'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 w-4 h-4 rounded-full bg-[var(--accent-ink)] transition-all ${
                        isDark ? 'right-0.5' : 'right-[18px]'
                      }`}
                    />
                  </span>
                </>
              )}
            </button>
          )}

          {/* 4 Compact Visual Theme Thumbnails */}
          {!isCollapsed && (
            <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="اختيار الثيم">
              {THEME_OPTIONS.map((t) => {
                const active = theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onChangeTheme(t.id)}
                    title={t.title}
                    aria-label={`ثيم ${t.title}`}
                    aria-pressed={active}
                    className={`p-1 border cursor-pointer transition-all text-center ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-color)] bg-[var(--bg-subtle)] hover:border-[var(--border-strong)] opacity-80 hover:opacity-100'
                    }`}
                    style={{ borderRadius: '10px' }}
                  >
                    <div className="h-6 rounded-md overflow-hidden mb-0.5">
                      <ThemeThumbnailPreview
                        theme={t.id}
                        customWallpaper={customWallpapers?.[t.id]}
                      />
                    </div>
                    <span className="text-[9.5px] font-bold text-[var(--text-primary)] block truncate">
                      {t.title}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Settings */}
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onOpenSettings();
            }}
            title="الإعدادات"
            className={`w-full min-h-[44px] border border-[var(--border-color)] bg-[var(--bg-subtle)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-2.5 cursor-pointer transition-colors ${
              isCollapsed ? 'justify-center px-0' : 'px-3'
            }`}
            style={{ borderRadius: 'var(--radius-inner)' }}
          >
            <Settings className="w-[17px] h-[17px] shrink-0" />
            {!isCollapsed && (
              <span className="text-[13px] font-bold flex-1 text-right whitespace-nowrap">
                الإعدادات
              </span>
            )}
          </button>

          {/* Minimal Offline Status Dot */}
          <div className="pt-1 flex justify-center">
            {!isCollapsed ? (
              <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-[var(--text-muted)]">
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: 'var(--emerald)' }}
                />
                <span>يعمل بدون إنترنت</span>
              </span>
            ) : (
              <span
                title="يعمل بدون إنترنت"
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: 'var(--emerald)' }}
              />
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop / Landscape Tablet Floating Vertical Glass Sidebar (Right Side in RTL) */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 sticky top-[72px] h-[calc(100vh-92px)] max-h-[820px] glass-sidebar p-3 z-20 transition-[width] duration-200 ${
          collapsed ? 'w-[76px]' : 'w-[232px]'
        }`}
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile / Narrow Tablet Slide-over Drawer */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex"
          style={{ backgroundColor: 'rgba(6, 4, 14, 0.56)', backdropFilter: 'blur(4px)' }}
          onClick={onCloseMobile}
        >
          <aside
            className="drawer-slide-right w-[264px] max-w-[84vw] h-full glass-sidebar p-4 mr-0 rounded-none border-l border-[var(--border-strong)]"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}
    </>
  );
}
