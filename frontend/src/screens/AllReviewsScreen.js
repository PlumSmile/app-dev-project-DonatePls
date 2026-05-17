import React, { useState, useEffect, useCallback, useContext } from 'react';
import { View, Text, FlatList, Image, StyleSheet, ActivityIndicator } from 'react-native';
import API_URL, { BASE_URL } from '../api/config';
import { ReviewsContext } from '../../App';

export default function AllReviewsScreen() {
  const { localReviews } = useContext(ReviewsContext);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchReviews = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/reviews`, {
        headers: {
          'ngrok-skip-browser-warning': 'true'
        }
      });
      const data = await response.json();
      if (data.success) {
        setReviews(data.reviews);
      }
    } catch (error) {
      console.error('Failed to fetch reviews:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const renderReviewItem = ({ item }) => (
    <View style={styles.reviewCard}>
      {(item.photo_path || item.localImageUri) ? (
        <Image
          source={{ uri: item.localImageUri || `${BASE_URL}/uploads/${item.photo_path}` }}
          style={styles.reviewImage}
        />
      ) : null}
      <View style={styles.reviewContent}>
        <Text style={styles.reviewComment}>
          {item.comment || 'No comment'}
        </Text>
        {/* <Text style={styles.reviewMeta}>
          ⭐ Rating: {item.rating || 5}
        </Text> */}
      </View>
    </View>
  );

  const allReviews = [...localReviews, ...reviews];

  return (
    <View style={styles.container}>
      {loading ? (
        <ActivityIndicator size="large" color="#e05a8d" style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={allReviews}
          keyExtractor={(item) => item._id}
          renderItem={renderReviewItem}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <Text style={styles.noReviewsText}>No reviews yet. Be the first to share!</Text>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9f9f9',
  },
  listContainer: {
    padding: 20,
    flexGrow: 1,
  },
  noReviewsText: {
    textAlign: 'center',
    color: '#999',
    fontSize: 16,
    marginTop: 50,
  },
  reviewCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 16,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  reviewImage: {
    width: '100%',
    height: 200,
  },
  reviewContent: {
    padding: 15,
  },
  reviewComment: {
    fontSize: 16,
    color: '#333',
    marginBottom: 8,
  },
  reviewMeta: {
    fontSize: 14,
    color: '#888',
  },
});
