import React, { useState, useEffect } from 'react';
import { Modal, View, StyleSheet, TextInput, Pressable, ActivityIndicator, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { X } from 'lucide-react-native';
import { Typography } from './Typography';
import { StarRating } from './StarRating';
import { useLanguage } from '../context/LanguageContext';
import { useSubmitReview } from '../hooks/api';
import { Colors } from '../utils/theme';

const USER_NAME_KEY = '@gamepulse_user_name';

interface ReviewFormModalProps {
  visible: boolean;
  onClose: () => void;
  gameId: number;
  gameTitle: string;
}

export const ReviewFormModal: React.FC<ReviewFormModalProps> = ({
  visible,
  onClose,
  gameId,
  gameTitle,
}) => {
  const { t } = useLanguage();
  const [userName, setUserName] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  const submitMutation = useSubmitReview(gameId);

  useEffect(() => {
    const loadUserName = async () => {
      try {
        let saved: string | null = null;
        if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
          saved = window.localStorage.getItem(USER_NAME_KEY);
        } else {
          saved = await AsyncStorage.getItem(USER_NAME_KEY);
        }
        if (saved) setUserName(saved);
      } catch (e) {
        // ignore
      }
    };
    if (visible) {
      loadUserName();
      setError('');
    }
  }, [visible]);

  const handleSubmit = async () => {
    const trimmedName = userName.trim();
    if (!trimmedName) {
      setError(t('nameRequired'));
      return;
    }
    if (rating < 1 || rating > 5) {
      setError(t('ratingRequired'));
      return;
    }

    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(USER_NAME_KEY, trimmedName);
      } else {
        await AsyncStorage.setItem(USER_NAME_KEY, trimmedName);
      }

      await submitMutation.mutateAsync({
        user_name: trimmedName,
        rating,
        comment: comment.trim() || undefined,
      });

      setComment('');
      onClose();
    } catch (err: any) {
      setError(err.message || 'Error');
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.header}>
            <Typography variant="h3" style={styles.title}>{t('writeReview')}</Typography>
            <Pressable onPress={onClose} hitSlop={10}>
              <X size={20} color={Colors.muted} />
            </Pressable>
          </View>
          <Typography variant="small" style={styles.subtitle} numberOfLines={1}>{gameTitle}</Typography>

          <View style={styles.ratingSection}>
            <StarRating rating={rating} interactive size={28} onRatingChange={setRating} />
          </View>

          <View style={styles.field}>
            <Typography variant="small" style={styles.label}>{t('yourName')}</Typography>
            <TextInput
              style={styles.input}
              value={userName}
              onChangeText={setUserName}
              placeholder={t('enterYourName')}
              placeholderTextColor={Colors.muted}
            />
          </View>

          <View style={styles.field}>
            <Typography variant="small" style={styles.label}>Review</Typography>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={comment}
              onChangeText={setComment}
              placeholder={t('yourReviewOptional')}
              placeholderTextColor={Colors.muted}
              multiline
              numberOfLines={3}
            />
          </View>

          {!!error && <Typography variant="small" style={styles.errorText}>{error}</Typography>}

          <Pressable
            style={[styles.submitButton, submitMutation.isPending && styles.submitDisabled]}
            onPress={handleSubmit}
            disabled={submitMutation.isPending}
          >
            {submitMutation.isPending ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <Typography variant="p" style={styles.submitText}>{t('submitReview')}</Typography>
            )}
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontWeight: 'bold',
  },
  subtitle: {
    color: Colors.muted,
    marginBottom: 16,
  },
  ratingSection: {
    alignItems: 'center',
    marginVertical: 12,
  },
  field: {
    marginBottom: 14,
  },
  label: {
    color: Colors.muted,
    marginBottom: 6,
  },
  input: {
    backgroundColor: Colors.cardSecondary,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: Colors.text,
    fontSize: 14,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  errorText: {
    color: '#ef4444',
    marginBottom: 12,
    textAlign: 'center',
  },
  submitButton: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  submitDisabled: {
    opacity: 0.6,
  },
  submitText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
});
