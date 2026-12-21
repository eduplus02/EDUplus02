import { useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAppStore } from '../store/useAppStore';
import {
  messageFromDb,
  studentFromDb,
  teacherFromDb,
} from '../lib/supabaseCrud';

export function useSupabaseRealtime() {
  const setState = useAppStore((s) => s.setState);
  const activeInstitutionId = useAppStore((s) => s.selectedInstitutionId);

  useEffect(() => {
    if (!activeInstitutionId) return;

    console.log('🔌 Realtime başlıyor...');

    // ==================== MESSAGES ====================
    const messagesChannel = supabase
      .channel('messages-realtime-' + activeInstitutionId)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'messages',
          filter: `institution_id=eq.${activeInstitutionId}`,
        },
        (payload) => {
          console.log('📨 Messages:', payload.eventType);

          if (payload.eventType === 'INSERT') {
            const newMsg = messageFromDb(payload.new);
            setState((prev) => ({
              ...prev,
              institutions: prev.institutions.map((inst) => {
                if (inst.id !== activeInstitutionId) return inst;

                // ✅ GUARD: Aynı ID zaten var mı?
                const exists = (inst.messages || []).some(
                  (m) => m.id === newMsg.id
                );
                if (exists) return inst;

                return {
                  ...inst,
                  messages: [newMsg, ...(inst.messages || [])],
                };
              }),
            }));
          } else if (payload.eventType === 'DELETE') {
            setState((prev) => ({
              ...prev,
              institutions: prev.institutions.map((inst) => {
                if (inst.id !== activeInstitutionId) return inst;
                return {
                  ...inst,
                  messages: (inst.messages || []).filter(
                    (m) => m.id !== payload.old.id
                  ),
                };
              }),
            }));
          } else if (payload.eventType === 'UPDATE') {
            const updated = messageFromDb(payload.new);
            setState((prev) => ({
              ...prev,
              institutions: prev.institutions.map((inst) => {
                if (inst.id !== activeInstitutionId) return inst;
                return {
                  ...inst,
                  messages: (inst.messages || []).map((m) =>
                    m.id === updated.id ? updated : m
                  ),
                };
              }),
            }));
          }
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          console.log('📡 Messages kanalı hazır');
        }
      });

    // ==================== STUDENTS ====================
    const studentsChannel = supabase
      .channel('students-realtime-' + activeInstitutionId)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'students',
          filter: `institution_id=eq.${activeInstitutionId}`,
        },
        (payload) => {
          console.log('🎓 Students:', payload.eventType);

          if (payload.eventType === 'INSERT') {
            const newStudent = studentFromDb(payload.new);
            setState((prev) => ({
              ...prev,
              institutions: prev.institutions.map((inst) => {
                if (inst.id !== activeInstitutionId) return inst;

                // ✅ GUARD
                const exists = (inst.students || []).some(
                  (s) => s.id === newStudent.id
                );
                if (exists) return inst;

                return {
                  ...inst,
                  students: [newStudent, ...(inst.students || [])],
                };
              }),
            }));
          } else if (payload.eventType === 'DELETE') {
            setState((prev) => ({
              ...prev,
              institutions: prev.institutions.map((inst) => {
                if (inst.id !== activeInstitutionId) return inst;
                return {
                  ...inst,
                  students: (inst.students || []).filter(
                    (s) => s.id !== payload.old.id
                  ),
                };
              }),
            }));
          } else if (payload.eventType === 'UPDATE') {
            const updated = studentFromDb(payload.new);
            setState((prev) => ({
              ...prev,
              institutions: prev.institutions.map((inst) => {
                if (inst.id !== activeInstitutionId) return inst;
                return {
                  ...inst,
                  students: (inst.students || []).map((s) =>
                    s.id === updated.id ? updated : s
                  ),
                };
              }),
            }));
          }
        }
      )
      .subscribe();

    // ==================== TEACHERS ====================
    const teachersChannel = supabase
      .channel('teachers-realtime-' + activeInstitutionId)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'teachers',
          filter: `institution_id=eq.${activeInstitutionId}`,
        },
        (payload) => {
          console.log('👨‍🏫 Teachers:', payload.eventType);

          if (payload.eventType === 'INSERT') {
            const newTeacher = teacherFromDb(payload.new);
            setState((prev) => ({
              ...prev,
              institutions: prev.institutions.map((inst) => {
                if (inst.id !== activeInstitutionId) return inst;

                // ✅ GUARD
                const exists = (inst.teachers || []).some(
                  (t) => t.id === newTeacher.id
                );
                if (exists) return inst;

                return {
                  ...inst,
                  teachers: [newTeacher, ...(inst.teachers || [])],
                };
              }),
            }));
          } else if (payload.eventType === 'DELETE') {
            setState((prev) => ({
              ...prev,
              institutions: prev.institutions.map((inst) => {
                if (inst.id !== activeInstitutionId) return inst;
                return {
                  ...inst,
                  teachers: (inst.teachers || []).filter(
                    (t) => t.id !== payload.old.id
                  ),
                };
              }),
            }));
          } else if (payload.eventType === 'UPDATE') {
            const updated = teacherFromDb(payload.new);
            setState((prev) => ({
              ...prev,
              institutions: prev.institutions.map((inst) => {
                if (inst.id !== activeInstitutionId) return inst;
                return {
                  ...inst,
                  teachers: (inst.teachers || []).map((t) =>
                    t.id === updated.id ? updated : t
                  ),
                };
              }),
            }));
          }
        }
      )
      .subscribe();

    // Cleanup
    return () => {
      console.log('🔌 Realtime kanalları kapatılıyor...');
      supabase.removeChannel(messagesChannel);
      supabase.removeChannel(studentsChannel);
      supabase.removeChannel(teachersChannel);
    };
  }, [activeInstitutionId, setState]);
}