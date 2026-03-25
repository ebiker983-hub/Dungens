import React from "react";
import { NativeTabs, Icon, Label } from "expo-router/unstable-native-tabs";

export default function TabLayout() {
  return (
    <NativeTabs>
      <NativeTabs.Trigger name="(heroes)">
        <Icon sf="person.2.fill" />
        <Label>Heroes</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="(dungeons)">
        <Icon sf="map.fill" />
        <Label>Dungeons</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="(shop)">
        <Icon sf="bag.fill" />
        <Label>Shop</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="(profile)">
        <Icon sf="person.circle.fill" />
        <Label>Profile</Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
