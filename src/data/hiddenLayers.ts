// Encoded hidden layers (Block 8) - decoded only after in-game unlock.
const K = [101,110,116,114,97,99,116,101,45,49,55,52,57,45,118,101,114,115,97,105,108,108,101,115,45,99,97,110,100,108,101,115];
const SHARDS: Record<string, string[]> = {
  'lucien:layer1': ['gdXimt7ynMKr1Imj3KP/gNzAjtXghOHpyuLOit/JgNfziszyhurzg4WQ0Iezzvbnlsj3jPDEgPydh9', 'nkgNfrlfjLk+7qh8zoxZa20badkt35lPvtiNbflbXMhPLMifbejdHslPnMkfmF1pul1pH6g/vzhdLJ', 'iN7ly/bDiNj4hvPnis/khdj6gZW80byNyurZm+b9htDggu+RivTyg/f3m/Lhke7Jhf7YyIC+3b6hle', 'Xw'],
  'lucien:layer3': ['jdrpl9H3k9Se14Ov3IPAg97ThdPqiN3zyMfGicj4gPPfgcj6huvCgZeD0K69xcPpl/Pbiuztg9ygh9vcg/bhm8TNku7sgPTkyK650ZmMkf/2l97Hi9DLnJHqgu7mierngubClPrckN672Ye83IjLgcrziP7Eiczpydnqgdj2gcvlisn/hMz4g7G40K69yPrgldvvjd', 'bWgumphsTdgejanNnikdnghtLjxbKK0rOnk+XIm97xitTgnJHvhMf+i9/VgMDul/3Lkf6216CY37v9gOL9hsTSicjkzuPjh+bPgc7oi8T9hMTkgZeL04y0yOvqnc/tjdXzgcugheLdgcfklN73kMn3jMjpyYmT0IGHkt/ImuLUivTKm4/Ih//iiN35jdrTlP/Vk/+p', '0re23Zbgg/j5idb1iN3Zy9/1i+PWgN7Gi8nhh+vkjaqb0oOIy+rll+PvjdTsgcuHgOHigeHwm9/Fk+jlhcjxyLaN0ZSOleX/kOHrhMPRm5jUidH9iN7FgdT/nd3vkN671Yuu3rnejdzBhOHHiN/Jys/whsvxgunhi/vRh9PgipG90LCPyObrmtzVjdThgcumhu/Vh+', 'zn'],
  'octave:layer3': ['gdXil9HSkv2C1ICA0Jb4gcjJhdXMifHCyvnljeTgg+XViNXXhvnwjbK636u5zvbonc/7jOHtgPSNhtjagvHAlN73nennhszny7m40pq3k/f+lffZis3AlqD1hPrVi//3gdTOl+f6kvKm1Im/1pH6g+76hvPoheD+ydvrit7qjd3Yi/zIhMfTjaqS1LS4xcLQl9XmiuztgP+ohMnggNbflP/qnN3sjMjpxZ660Z2Kk8Hol9nkivTKl5b1hOj9i//3itL4mtHgkci916+b3Zbgguj3gunuiN7lydjviPnJg', 'cvohtrKhdnOg6e704+vyuzhmsPijMH8jPagh9nkjcbnlsHFkMjbhO7hxZ6624W3leX+lsTQif7plaXyhdbkisXEitL4lPnMkN6j1Y+/0LDUgcr5h/TJi//3zuPjjeThgvvTis7AhN7ngJSF0q+Zyc7fl+/JjdX8g8KNiubijc3TlffwnMbUhePqxZa10IW6nsfZm9/3hezlnJHvhvnhisjIg/nCmt77ksmN1qq03K3Mis7/hdL6iN79xOHCiPPajcbSi9nUhd/ugZe30qiRyc7vm+7DjvbogcmXivzMge', 'XoldXWnM39hfXIxJCN24WhkO/4lP32hMP4lqv6idH/itfSg/L9ldzRkfWg1q2w0Z31gN/jiO7gj+Xxxe3Ki9T4gMvwi/TghOzEgL2/2Ii1xdvDl9z+j+zXgui8hPvqgNbflvnGku3Ehf3ly62+0b+0k9X9m9Hqi/bhl5fZjtLoiN7lgvHRm+DwnOKH1ICF3ovNgMXHhMrHid/myujQi+vGg+/siszyh87Rhq2z04+vyuzhlOTqjNLng/qmhMnRgsPqmsTbnNXzi+TYyqWM0IGtk+rYltHmhPPum7Ljgu7', 'm'],
  'guy:layer1': ['gdXilM7skN2H1LeI3qLbguj3hM3wheL/wt/ticnlg/rliOj7if/Vgq6q3reEyvDhlsnnhtDggc+3h9nu', 'gNTPl9/Uke7JhvvVyYm93I6ekt3ylc/cg9D/lZ/Ch/LthfrAgdfknd3vnOKH1ICF37jGg/n+hMT8g9n/', 'xdTSi9T9gMrRiOPEhM7SjLST3rO1yuzhl/ztjdbWjfuzjN3igePPm9LdnPXLhsPUxLOU0IGtk+j4kOHr'],
  'guy:layer2': ['gdXil+zikN2u1IW10K/VgMvHjtXgidLHxNjviMnggPrCh+3QhvnwgZWx04m0xfzImubfjMjLgMulhunegffblujMkffYhOjuyYux0IK7ntLBm+n3g9Dplqv6hdHFi97qg', 'dXilenVkN+f3ou436nJg/b8h/3aiN7lxdz6iMnggPrCh+3QguP2gqWH046Ly/zvlszAj/75gcmrjN30h+zpltn5ku72hvHuxb+G0Ym5k8vElPvtiNbfl5XuhPLMierDgd', 'b+mtjFnNKe0re22q37gcnlh+Pmi8f9yurmiOnNgOj7iOnXhtHsgIiM2Ii1yc7llejVjNTKgO+Fi9vFjNLcnNnikcjrhs7wyYm83Ia1kPn7l9npiePplbrEieb6hfv4hu7', '2'],
  'shared:fontenoy': ['VFlAR4TawFDLrb8FCMvhwJbL0Y7l1YD5h4TyyILk/ZbY15vO7YfO6ci8ttGLrJH/9pbx/ITJ2paD6oXT+IjdyYDR45Tl3JHjttSZrNC3+YDpzobn54nLxcv07ofO/YD20IvzyIfr7IqRvdKyi8Ti7pTk14zv2YHOoofb6IvQ6ZrMwpzQyoXqz8iSh9K6p5Lf9Jzd5YXFy5Sw44XV8onb84D16prW8pflr9WNuNyg94HI/4Tb7Yv/98jS5IrY5oP97IbJ3ojK2ICJhd+LhMnO75f92obQ4IP4pIfc4YDW45TZ3pPJ0ozI/smKodCCgZP+7Jbp2YX00JSX3If50onjwYz6/5fW0ZPeotaMp9', '+w6Yby8YTY6YjZ+cv/4YvB0YLp4Yjo+YTs/4atsNKZn8Tvx5v07Y726I37s4fd2o302pbV+pz484XZ3sitn927jpDJ05bn24X47pqq74Lu5ort64D++pfQ5pDZp9SrnN+n04Dj+Yju4Inj6s7j7YbQ8YDD8YnFwYfX74CondC8jMrs4ZvazY3UwYDPlIbu+YLv75Dl45vO7Ybk8MWUiNGXpJH/9pbx5InP1ZeS/oXT64jf9Ybu9pba7Z3njtWMkdy9+IrO/4T5+YTAzMjN6IvrxoPP8Yb/w4To842YhdGZgsrs4ZrU84Hl3orPoYb9xoHj1Zfd5JDK4Yr16MSwutOCrpLc0pfa/4nwzZWl', '+4Ty3ojd+YPc1Zri3pHkt9S/hN638oHI+I7V94nU9snf64rf4ozxxorP14Tz+oGVvNKokcnM35f67IHb3437s4zd4oDX85Xm3ZvO7YbS58uvq927jpPB25XTyIrw7JWj6oTK0IPZ/4HX65rP2539ktSHoNGn5IHK/oXV9orIyM7j44rcyIHJ34bE84Xa64OfkNG0k8XJ4pfc2I/61YrPoYfY8Yzc5Jrm05LAwIb6+sWBsty+h5PSw5Dh64jU6JuL4oTo/Yrt44HW9JT32pLJjdS4kt2V9oPkyobz6InlycLf7Yrd84HL6IbS84nN3YKjmNKaj8vt2pbI2o3R+YHJl4bv8Yzc4JvV75fy4w', '=='],
};

function decodeShard(parts: string[]): string {
  const b64 = parts.join("");
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i) ^ K[i % K.length];
  }
  return new TextDecoder("utf-8").decode(bytes);
}

export function getDecodedHiddenLayers(charId: string, unlocked: string[]): string[] {
  const out: string[] = [];
  for (const layer of unlocked) {
    const key = `${charId}:${layer}`;
    if (SHARDS[key]) {
      out.push(decodeShard(SHARDS[key]));
    }
  }
  if (unlocked.includes("fontenoy") && (charId === "lucien" || charId === "guy")) {
    out.push(decodeShard(SHARDS["shared:fontenoy"]));
  }
  return out;
}
