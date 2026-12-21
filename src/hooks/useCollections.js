import { useMemo } from 'react';
import { useAppStore } from '../store/useAppStore';
import { useToast } from '../contexts/ToastContext';
import {
  createRecord,
  updateRecord,
  deleteRecord,
  upsertAttendanceRecord,
  lessonToDb,
  lessonFromDb,
  attendanceToDb,
  attendanceFromDb,
  examToDb,
  examFromDb,
  accountingToDb,
  accountingFromDb,
  directConversationToDb,
  directConversationFromDb,
  messageToDb,
  messageFromDb,
} from '../lib/supabaseCrud';

export function useCollections(activeInstitutionId) {
  const updateInstitutionById = useAppStore((s) => s.updateInstitutionById);
  const toast = useToast();

  return useMemo(() => {
    const makeHandlers = (key, table, toDb, fromDb, messages) => {
      const add = async (institutionId, item) => {
        try {
          const dbData = toDb(item, institutionId);
          const created = await createRecord(table, dbData);
          const newItem = fromDb(created);

          updateInstitutionById(institutionId, (inst) => ({
            ...inst,
            [key]: [newItem, ...(inst[key] || [])],
          }));

          console.log(`✅ ${table} eklendi:`, newItem.id);

          if (messages.added) toast.success(messages.added(newItem));
        } catch (err) {
          console.error(`❌ ${table} ekleme hatası:`, err);
          toast.error(`Eklenemedi: ${err.message || 'Bilinmeyen hata'}`);
        }
      };

      const remove = async (institutionId, itemId) => {
        try {
          await deleteRecord(table, itemId);

          updateInstitutionById(institutionId, (inst) => ({
            ...inst,
            [key]: (inst[key] || []).filter((i) => i.id !== itemId),
          }));

          console.log(`✅ ${table} silindi:`, itemId);

          if (messages.removed) toast.success(messages.removed());
        } catch (err) {
          console.error(`❌ ${table} silme hatası:`, err);
          toast.error(`Silinemedi: ${err.message || 'Bilinmeyen hata'}`);
        }
      };

      return { add, remove };
    };

    return {
      // Sadece Supabase'e yazan koleksiyonlar
      lessons: makeHandlers('lessons', 'lessons', lessonToDb, lessonFromDb, {
        added: (l) => `"${l.title}" dersi programa eklendi.`,
        removed: () => 'Ders kaydı kaldırıldı.',
      }),
      messages: makeHandlers(
        'messages',
        'messages',
        messageToDb,
        messageFromDb,
        {
          added: () => 'Kurum duyurusu yayınlandı.',
          removed: () => 'Duyuru kaldırıldı.',
        }
      ),
      exams: makeHandlers('exams', 'exams', examToDb, examFromDb, {
        added: (e) => `"${e.examTitle}" deneme sonucu eklendi.`,
        removed: () => 'Deneme sonucu silindi.',
      }),
      accounting: makeHandlers(
        'accounting',
        'accounting',
        accountingToDb,
        accountingFromDb,
        {
          added: (a) =>
            `${a.type} kaydı (${(Number(a.amount) || 0).toLocaleString(
              'tr-TR'
            )} TL) eklendi.`,
          removed: () => 'Muhasebe kaydı silindi.',
        }
      ),
      // Attendance: upsert kullanır (duplicate key hatası önleri)
      attendance: {
        add: async (institutionId, item) => {
          try {
            const dbData = attendanceToDb(item, institutionId);
            const { updated, record } = await upsertAttendanceRecord(institutionId, dbData);
            const newItem = attendanceFromDb(record);

            updateInstitutionById(institutionId, (inst) => ({
              ...inst,
              attendance: [newItem, ...(inst.attendance || [])],
            }));

            console.log(`✅ attendance kaydı ${updated ? 'güncellendi' : 'eklendi'}:`, newItem.id);
            toast.success(`${item.studentName} için yoklama (${item.status}) kaydedildi.`);
          } catch (err) {
            console.error(`❌ attendance ekleme hatası:`, err);
            toast.error(`Eklenemedi: ${err.message || 'Bilinmeyen hata'}`);
          }
        },
        remove: async (institutionId, itemId) => {
          try {
            await deleteRecord('attendance', itemId);

            updateInstitutionById(institutionId, (inst) => ({
              ...inst,
              attendance: (inst.attendance || []).filter((i) => i.id !== itemId),
            }));

            console.log(`✅ attendance silindi:`, itemId);
            toast.success('Yoklama kaydı silindi.');
          } catch (err) {
            console.error(`❌ attendance silme hatası:`, err);
            toast.error(`Silinemedi: ${err.message || 'Bilinmeyen hata'}`);
          }
        },
      },
      directConversations: makeHandlers(
        'directConversations',
        'direct_conversations',
        directConversationToDb,
        directConversationFromDb,
        {
          added: () => 'Mesaj iletildi.',
          removed: () => 'Mesajlaşma konusu silindi.',
        }
      ),
    };
  }, [updateInstitutionById, toast, activeInstitutionId]);
}