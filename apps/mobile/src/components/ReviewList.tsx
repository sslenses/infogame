import React, { useState } from 'react';
import { View, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { MessageSquarePlus } from 'lucide-react-native';
import { Typography } from './Typography';
import { StarRating } from './StarRating';
import { ReviewFormModal } from './ReviewFormModal';
import { useLanguage } from '../context/LanguageContext';
import { useGameReviews, RatingStats } from '../hooks/api';
import { Colors } from '../utils/theme';

interface ReviewListProps {
  gameId: number;
  gameTitle: string;
  ratingStats?: RatingStats;
}

export const ReviewList: React.FC<ReviewListProps> = ({ gameId, gameTitle, ratingStats }) => {
  const { t } = useLanguage();
  const [modalVisible, setModalVisible] = useState(false);
  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } = useGameReviews(gameId);

  const reviews = data?.pages.flatMap((page) => page.data || []).filter(Boolean) || [];

  const avgRating = ratingStats?.average_rating || 0;
  const totalCount = ratingStats?.total_reviews || 0;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Typography variant="h3" style={styles.title}>{t('communityReviews')}</Typography>
        <Pressable
          style={styles.writeButton}
          onPress={() => setModalVisible(true)}
          android_ripple={{ color: 'rgba(249, 115, 22, 0.3)' }}
        >
          <MessageSquarePlus size={16} color="#ffffff" style={{ marginRight: 6 }} />
          <Typography variant="small" style={styles.writeText}>{t('writeReview')}</Typography>
        </Pressable>
      </View>

      <View style={styles.statsCard}>
        <View style={styles.statsLeft}>
          <Typography variant="h1" style={styles.avgText}>{avgRating > 0 ? avgRating.toFixed(1) : '-'}</Typography>
          <StarRating rating={avgRating} size={16} />
          <Typography variant="small" style={styles.countText}>{totalCount} ulasan</Typography>
        </View>
      </View>

      {isLoading ? (
        <ActivityIndicator color={Colors.primary} style={{ marginVertical: 20 }} />
      ) : reviews.length === 0 ? (
        <View style={styles.emptyCard}>
          <Typography variant="p" style={styles.emptyText}>{t('noReviewsYet')}</Typography>
        </View>
      ) : (
        <View style={styles.list}>
          {reviews.map((rev) => (
            <View key={rev.id} style={styles.reviewCard}>
              <View style={styles.cardHeader}>
                <View style={styles.avatar}>
                  <Typography variant="small" style={styles.avatarText}>
                    {rev.user_name.charAt(0).toUpperCase()}
                  </Typography>
                </View>
                <View style={styles.metaInfo}>
                  <Typography variant="p" style={styles.userName}>{rev.user_name}</Typography>
                  <StarRating rating={rev.rating} size={14} />
                </View>
                <Typography variant="small" style={styles.dateText}>
                  {new Date(rev.created_at).toLocaleDateString()}
                </Typography>
              </View>
              {!!rev.comment && (
                <Typography variant="p" style={styles.commentText}>{rev.comment}</Typography>
              )}
            </View>
          ))}
          {hasNextPage && (
            <Pressable
              style={styles.moreButton}
              onPress={() => fetchNextPage()}
              disabled={isFetchingNextPage}
            >
              <Typography variant="small" style={styles.moreText}>
                {isFetchingNextPage ? '...' : 'Load More'}
              </Typography>
            </Pressable>
          )}
        </View>
      )}

      <ReviewFormModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        gameId={gameId}
        gameTitle={gameTitle}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 20,
    marginBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontWeight: 'bold',
  },
  writeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  writeText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  statsCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
    alignItems: 'center',
  },
  statsLeft: {
    alignItems: 'center',
  },
  avgText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 2,
  },
  countText: {
    color: Colors.muted,
    marginTop: 4,
  },
  emptyCard: {
    padding: 24,
    backgroundColor: Colors.card,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyText: {
    color: Colors.muted,
  },
  list: {
    gap: 12,
  },
  reviewCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  avatarText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  metaInfo: {
    flex: 1,
  },
  userName: {
    fontWeight: 'bold',
    fontSize: 14,
    marginBottom: 2,
  },
  dateText: {
    color: Colors.muted,
    fontSize: 12,
  },
  commentText: {
    color: Colors.text,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
  },
  moreButton: {
    paddingVertical: 10,
    alignItems: 'center',
  },
  moreText: {
    color: Colors.primary,
    fontWeight: 'bold',
  },
});
