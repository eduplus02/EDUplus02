import React, { useEffect, useRef } from 'react';
import { useAppStore } from '../store/useAppStore';
import { formatDistanceToNow } from 'date-fns';
import { tr } from 'date-fns/locale';
import {
  Bell,
  BellOff,
  X,
  Check,
  MessageCircle,
  User,
  Calendar,
  AlertCircle,
  Users,
  BookOpen
} from 'lucide-react';

export default function NotificationPanel() {
  const {
    notifications,
    addNotification,
    removeNotification,
    clearNotifications,
    markNotificationAsRead,
    requestNotificationPermission,
    setNotificationsPermission,
  } = useAppStore();

  const { permission, permissionRequested, list } = notifications;
  const panelRef = useRef(null);
  const unreadCount = list.filter((n) => !n.read).length;

  useEffect(() => {
    if (!permissionRequested && permission === 'default') {
      requestNotificationPermission();
    }
  }, [permissionRequested, permission, requestNotificationPermission]);

  const handleNotificationClick = (notification) => {
    if (!notification.read) {
      markNotificationAsRead(notification.id);
    }
  };

  const handleClearAll = () => {
    clearNotifications();
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'message':
        return <MessageCircle className="w-5 h-5" />;
      case 'user':
        return <User className="w-5 h-5" />;
      case 'announcement':
        return <Bell className="w-5 h-5" />;
      case 'warning':
        return <AlertCircle className="w-5 h-5" />;
      case 'assignment':
        return <BookOpen className="w-5 h-5" />;
      default:
        return <Bell className="w-5 h-5" />;
    }
  };

  const getNotificationAvatar = (actor) => {
    if (!actor) return <User className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center" />;
    return (
      <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
        <span className="text-xs font-medium text-blue-700 dark:text-blue-200">
          {actor.charAt(0).toUpperCase()}
        </span>
      </div>
    );
  };

  const getNotificationColor = (type) => {
    const colors = {
      message: 'bg-blue-50 dark:bg-blue-900/20',
      user: 'bg-green-50 dark:bg-green-900/20',
      announcement: 'bg-purple-50 dark:bg-purple-900/20',
      warning: 'bg-yellow-50 dark:bg-yellow-900/20',
      assignment: 'bg-indigo-50 dark:bg-indigo-900/20',
    };
    return colors[type] || 'bg-gray-50 dark:bg-gray-900/20';
  };

  const formatTime = (timestamp) => {
    try {
      return formatDistanceToNow(new Date(timestamp), {
        locale: tr,
        addSuffix: true,
      });
    } catch {
      return timestamp;
    }
  };

  if (permission === 'denied') {
    return (
      <div className="fixed bottom-4 right-4 z-[9999] bg-red-50 border border-red-200 dark:bg-red-900/20 dark:border-red-800 rounded-xl p-4 max-w-sm shadow-lg backdrop-blur-md bg-white/80 dark:bg-gray-800/80">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <h3 className="text-sm font-medium text-red-900 dark:text-red-100">
              Bildirimler Engellendi
            </h3>
            <p className="text-sm text-red-700 dark:text-red-300 mt-1">
              WhatsApp bildirimleri almak için tarayıcı bildirim izinlerini açın.
            </p>
            <button
              onClick={requestNotificationPermission}
              className="mt-2 text-xs text-red-800 dark:text-red-200 underline hover:text-red-900 dark:hover:text-red-100"
            >
              İzin Talep Et
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeNotifications = list.slice(0, 10);

  return (
    <div
      ref={panelRef}
      className="fixed bottom-4 right-4 z-[9999] w-full max-w-sm max-h-96 overflow-y-auto"
    >
      <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-md rounded-2xl shadow-2xl border border-white/20 dark:border-gray-700/30">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700/50">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              Bildirimler
            </h2>
            {unreadCount > 0 && (
              <span className="bg-blue-600 text-white text-xs font-medium w-5 h-5 rounded-full flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </div>
          {list.length > 0 && (
            <button
              onClick={handleClearAll}
              className="text-xs text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 underline"
            >
              Temizle
            </button>
          )}
        </div>

        {/* Notification List */}
        {activeNotifications.length === 0 ? (
          <div className="p-8 text-center">
            <Bell className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {permission === 'granted' ? 'Yeni bildirim yok' : 'Bildirim izni verildi, yeni bildirimler burada gözükecek'}
            </p>
          </div>
        ) : (
          <ul className="max-h-64 overflow-y-auto">
            {activeNotifications.map((notification) => {
              const Icon = (() => {
                switch (notification.type) {
                  case 'message': return MessageCircle;
                  case 'user': return User;
                  case 'announcement': return Bell;
                  case 'warning': return AlertCircle;
                  case 'assignment': return BookOpen;
                  default: return Bell;
                }
              })();

              return (
                <li
                  key={notification.id}
                  onClick={() => handleNotificationClick(notification)}
                  className={`p-4 border-b border-gray-100 dark:border-gray-700/50 last:border-b-0 cursor-pointer transition-all duration-200 ${
                    !notification.read
                      ? 'bg-blue-50 dark:bg-blue-900/20'
                      : 'hover:bg-gray-50 dark:hover:bg-gray-700/20'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {notification.actor ? (
                      <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center flex-shrink-0">
                        <span className="text-xs font-medium text-blue-700 dark:text-blue-200">
                          {notification.actor.charAt(0).toUpperCase()}
                        </span>
                      </div>
                    ) : (
                      <Icon className="w-8 h-8 text-gray-400 dark:text-gray-500 flex-shrink-0" />
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className={`text-sm font-medium ${
                            !notification.read
                              ? 'text-blue-900 dark:text-blue-100'
                              : 'text-gray-900 dark:text-gray-100'
                          }`}>
                            {notification.sender || notification.actor || notification.title}
                          </p>
                          <p className="text-sm text-gray-600 dark:text-gray-300 mt-0.5">
                            {notification.message || notification.content}
                          </p>
                        </div>
                        {!notification.read && (
                          <span className="w-2 h-2 bg-blue-600 dark:bg-blue-400 rounded-full flex-shrink-0" />
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-2 text-xs text-gray-400 dark:text-gray-500">
                        <Calendar className="w-3 h-3" />
                        {formatTime(notification.timestamp)}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}