import React, { useState, useEffect, useContext, useCallback } from 'react';
import { View, Text, FlatList, Image, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import API_URL, { BASE_URL } from '../api/config';
import { CartContext, DonatedItemsContext } from '../../App';

export default function MarketplaceScreen({ navigation }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userToken, setUserToken] = useState('demo_token'); // Mock token
  const { addToCart } = useContext(CartContext);
  const { donatedItems } = useContext(DonatedItemsContext);

  const fetchItems = async () => {
    try {
      const response = await fetch(`${API_URL}/items`, {
        headers: {
          'ngrok-skip-browser-warning': 'true'
        }
      });
      const data = await response.json();
      if (data.success) {
        setItems(data.items);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchItems();
    }, [])
  );

  // Merge server items with locally donated items
  const allItems = [...donatedItems, ...items];

  const renderItem = ({ item }) => {
    // Determine image source: local URI for donated items, server URL for backend items
    let imageSource = null;
    if (item.localImageUri) {
      imageSource = { uri: item.localImageUri };
    } else if (item.image_path) {
      imageSource = { uri: `${BASE_URL}/uploads/${item.image_path}` };
    }

    return (
      <View style={styles.card}>
        {imageSource ? (
          <Image 
            source={imageSource} 
            style={styles.image} 
          />
        ) : (
          <View style={styles.placeholderImage}><Text>No Image</Text></View>
        )}
        <View style={styles.info}>
          <Text style={styles.title}>{item.title}</Text>
          <Text style={styles.description} numberOfLines={2}>{item.description}</Text>
          <Text style={styles.freeTag}>FREE</Text>
          <TouchableOpacity style={styles.addButton} onPress={() => addToCart(item)}>
            <Text style={styles.addButtonText}>Add to Cart</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.donateButton}
        onPress={() => navigation.navigate('Donate')}
      >
        <Text style={styles.donateButtonText}>🎁 Donate</Text>
      </TouchableOpacity>
      {loading ? (
        <ActivityIndicator size="large" color="#e05a8d" />
      ) : (
        <FlatList
          data={allItems}
          keyExtractor={(item) => item._id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.emptyText}>No items available. Tap "Donate" to add one!</Text>}
        />
      )}
      <TouchableOpacity 
        style={styles.fab} 
        onPress={() => navigation.navigate('Cart')}
      >
        <Text style={styles.fabText}>🛒 Cart</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9f9f9' },
  donateButton: {
    backgroundColor: '#fff',
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 25,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 4,
    borderWidth: 2,
    borderColor: '#e05a8d',
    elevation: 3,
    shadowColor: '#e05a8d',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  donateButtonText: {
    color: '#e05a8d',
    fontWeight: 'bold',
    fontSize: 16,
  },
  headerButton: { marginRight: 15, padding: 5 },
  headerButtonText: { color: '#fff', fontWeight: 'bold' },
  list: { padding: 15 },
  card: { 
    flexDirection: 'row', 
    backgroundColor: '#fff', 
    borderRadius: 12, 
    marginBottom: 15,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4
  },
  image: { width: 100, height: 100 },
  placeholderImage: { width: 100, height: 100, backgroundColor: '#e0e0e0', justifyContent: 'center', alignItems: 'center' },
  info: { flex: 1, padding: 10, justifyContent: 'space-between' },
  title: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  description: { fontSize: 14, color: '#666', marginBottom: 2 },
  freeTag: { 
    fontSize: 12, fontWeight: 'bold', color: '#4CAF50', 
    marginBottom: 4,
  },
  addButton: { backgroundColor: '#e05a8d', padding: 8, borderRadius: 5, alignItems: 'center' },
  addButtonText: { color: '#fff', fontWeight: 'bold' },
  emptyText: { textAlign: 'center', marginTop: 50, fontSize: 16, color: '#888' },
  fab: { 
    position: 'absolute', bottom: 20, right: 20, 
    backgroundColor: '#333', paddingVertical: 12, paddingHorizontal: 20, 
    borderRadius: 30, elevation: 5
  },
  fabText: { color: '#fff', fontWeight: 'bold', fontSize: 16 }
});
