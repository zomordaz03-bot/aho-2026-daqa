import { View } from "react-native";
import { Button, HelperText, List, TextInput } from "react-native-paper";
import { useAddressSearch } from "../../../shared/use-address-search";
import type { AddressSuggestion } from "../../../shared/address-search";
import { searchAddresses } from "@/lib/maps";

export default function AddressSearch({ point, onSelect }: { point: { lat: number; lng: number } | null; onSelect: (result: AddressSuggestion) => void }) {
  const search = useAddressSearch(searchAddresses, point);
  return <View>
    <TextInput mode="outlined" label="ابحث عن شارع أو مكان" accessibilityLabel="ابحث عن شارع أو مكان" value={search.query} onChangeText={search.changeQuery} maxLength={160} left={<TextInput.Icon icon="magnify" />} right={search.query ? <TextInput.Icon icon="close" accessibilityLabel="مسح البحث" onPress={() => search.changeQuery("")} /> : undefined} />
    {search.status === "loading" && <HelperText type="info">جاري البحث</HelperText>}
    {search.results.map((result) => <List.Item key={result.id} title={result.label} titleNumberOfLines={3} left={(props) => <List.Icon {...props} icon="map-marker-outline" />} onPress={() => { search.changeQuery(""); onSelect(result); }} />)}
    {search.status === "ready" && !search.results.length && <HelperText type="info">مفيش نتائج، جرّب اسم شارع أو مكان تاني</HelperText>}
    {search.status === "error" && <View><HelperText type="error">تعذر البحث عن المكان</HelperText><Button icon="reload" onPress={search.retry}>إعادة المحاولة</Button></View>}
  </View>;
}