import { useState } from 'react';
import {
  // 👉🏼 2026.11.08 ActivityIndicator는 작업이 진행 중임을 보여주는 로딩 표시 컴포넌트이다.
  ActivityIndicator,
  Image,
  // Linking은 웹 주소를 휴대전화 브라우저와 같은 외부 앱으로 열 때 사용한다.
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
/**
 * 👉🏼 2026.11.08 `* as ImagePicker`는 패키지가 제공하는 기능 전체를 ImagePicker라는 객체로 묶어 가져오는 문법이다.
 * 따라서 갤러리를 열 때는 `ImagePicker.launchImageLibraryAsync`처럼 객체 이름 뒤에 필요한 기능을 붙여 사용한다.
 */
import * as ImagePicker from 'expo-image-picker';

/**
 * 👉🏼 2026.11.08 ImagePicker는 선택한 사진 자체가 아니라 사진의 위치를 나타내는 URI를 반환한다.
 * 이 URI를 서버로 전송 가능한 File 객체로 변환하기 위해 expo-file-system에서 File만 선택해 가져온다.
 */
import { File } from 'expo-file-system';

/**
 * 👉🏼 2026.11.08 File 객체가 포함된 FormData를 서버로 전송하기 위해 Expo의 fetch를 가져온다.
 * fetch는 요청 주소와 설정을 받아 HTTP 요청을 보내며, 서버 응답을 Promise 형태로 반환한다.
 */
import { fetch } from 'expo/fetch';

import { StatusBar } from 'expo-status-bar';

/**
 * 👉🏼 2026.11.08 레고 부품 사진을 분석할 Brickognize API 주소를 상수로 저장한다.
 * API 주소는 실행 중에 바꿀 필요가 없으므로 const로 선언하며, `top_k_items=3`을 붙여 유사한 후보를 최대 3개까지 요청한다.
 */
const BRICKOGNIZE_PARTS_URL =
  'https://api.brickognize.com/predict/parts/?top_k_items=3';
  const REBRICKABLE_API_KEY =
  process.env.EXPO_PUBLIC_REBRICKABLE_API_KEY;
  
export default function App() {
  const [hasStarted, setHasStarted] = useState(false);
  const [setNumber, setSetNumber] = useState('');
  const [setNumberError, setSetNumberError] = useState('');
  const [setInfo, setSetInfo] = useState(null);
const [isLoadingSet, setIsLoadingSet] = useState(false);
  /**
   * 👉🏼 2026.11.08 화면이 기억해야 하는 값을 useState를 이용해 상태(state)로 관리한다.
   * useState는 현재 값과 그 값을 변경하는 함수를 배열로 반환하므로, 구조 분해 할당을 이용해 두 값을 각각 받는다.
   * 상태 변경 함수를 실행하면 React가 새로운 값을 기준으로 화면을 다시 렌더링한다. null은 아직 값이 없음을, false는 현재 분석 중이 아님을 나타낸다.
   */
  const [selectedImage, setSelectedImage] = useState(null);
  const [recognizedPart, setRecognizedPart] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [resetVisible, setResetVisible] = useState(false);

  /**
   * 👉🏼 2026.11.08 안내와 오류 메시지를 하나의 공통 모달로 표시하기 위해 필요한 상태이다.
   * isMessageModalVisible은 모달의 표시 여부를 관리하고, modalTitle과 modalMessage는 모달에 표시할 제목과 내용을 저장한다.
   */
  const [isMessageModalVisible, setIsMessageModalVisible] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalMessage, setModalMessage] = useState('');

  /**
   * 👉🏼 2026.11.08 제목과 내용을 매개변수로 받아 공통 메시지 모달을 여는 함수이다.
   * 여러 오류 처리 구간에서 같은 상태 변경 코드를 반복하지 않도록 하나의 함수로 묶어 재사용한다.
   */
  function showMessage(title, message) {
    setModalTitle(title);
    setModalMessage(message);
    setIsMessageModalVisible(true);
  }

  // 👉🏼 2026.11.08 모달 표시 상태를 false로 변경해 모달을 닫는다.
  function closeMessage() {
    setIsMessageModalVisible(false);
  }
    async function fetchSetInfo() {
  const enteredNumber = setNumber.trim();

  if (!enteredNumber) {
    showMessage(
      'Set number required',
      'Please enter a LEGO set number.'
    );

    return false;
  }

  // Rebrickable에서는 일반적으로 75192-1 같은 형식을 사용한다.
  const rebrickableSetNumber = enteredNumber.includes('-')
    ? enteredNumber
    : `${enteredNumber}-1`;

  setIsLoadingSet(true);

  try {
    const response = await fetch(
      `https://rebrickable.com/api/v3/lego/sets/${rebrickableSetNumber}/`,
      {
        method: 'GET',
        headers: {
          Authorization: `key ${REBRICKABLE_API_KEY}`,
          Accept: 'application/json',
        },
      }
    );

    if (!response.ok) {
      throw new Error(`Set request failed: ${response.status}`);
    }

    const data = await response.json();

    console.log('Rebrickable set info:', data);

    setSetInfo(data);

    return true;
  } catch (error) {
    console.error(error);

    showMessage(
      'Set not found',
      'BrickBack could not find this LEGO set. Please check the set number.'
    );

    return false;
  } finally {
    setIsLoadingSet(false);
  }

  }
  async function startApp() {
  if (!setNumber.trim()) {
    setSetNumberError('Please enter a LEGO set number.');
    return;
  }

  setSetNumberError('');

  const success = await fetchSetInfo();

  if (success) {
    setHasStarted(true);
  }
}
  const showResetModal = () => {
  setResetVisible(true);
};

const closeResetModal = () => {
  setResetVisible(false);
};

const resetApp = () => {
  setSelectedImage(null);
  setRecognizedPart(null);
  setResetVisible(false);
};

  /**
   * 👉🏼 2026.11.08 갤러리를 열고 사용자가 선택한 사진 정보를 상태에 저장하는 함수이다.
   * 갤러리 선택은 결과가 즉시 결정되지 않는 비동기 작업이므로 함수를 async로 선언하고, await로 결과를 받은 뒤 다음 코드를 실행한다.
   */
  async function handleSelectImage() {
    // try 안에서 오류가 발생하면 앱을 중단하지 않고 catch로 이동해 오류를 처리한다.
    try {
      /**
       * launchImageLibraryAsync는 휴대전화 갤러리를 열고 선택 결과를 Promise로 반환한다.
       * await를 사용하면 사용자가 사진을 선택하거나 취소할 때까지 기다린 후 result에 결과를 저장한다.
       */
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      /**
       * 사용자가 선택을 취소했거나 실제 사진 정보가 없으면 이후 작업을 진행할 수 없으므로 return으로 함수를 종료한다.
       * `||`는 두 조건 중 하나라도 참인지 확인하고, `?.`는 앞의 값이 없을 때 오류 대신 undefined를 반환하는 optional chaining 문법이다.
       */
      if (result.canceled || !result.assets?.[0]) {
        return;
      }

      // assets는 선택한 사진 정보가 담긴 배열이며, [0]은 그 배열의 첫 번째 사진을 가리킨다.
      setSelectedImage(result.assets[0]);

      // 👉🏼 2026.11.08 새 사진을 선택하면 이전 인식 결과가 남지 않도록 recognizedPart를 null로 초기화한다.
      setRecognizedPart(null);
    } catch (error) {
      console.error(error);
      showMessage('사진 선택 실패', '사진을 불러오지 못했습니다. 다시 시도해주세요.');
    }
  }

  // 👉🏼 2026.11.08 선택한 사진을 Brickognize에 전송하고 가장 유사한 부품을 상태에 저장하는 함수이다.
  async function handleRecognizePart() {
    /**
     * 선택한 사진의 URI가 없거나 이미 분석 중이면 API 요청을 보내지 않는다.
     * `!`는 값의 참과 거짓을 반대로 바꾸므로, `!selectedImage?.uri`는 사용할 사진 URI가 없다는 조건을 나타낸다.
     */
    if (!selectedImage?.uri || isAnalyzing) {
      if (!selectedImage?.uri) {
        showMessage(
          '사진이 필요합니다',
          '먼저 레고 부품 사진을 선택해주세요.'
        );
      }

      return;
    }

    // 요청을 시작하기 전에 로딩 상태를 켜고, 화면에 남아 있는 이전 인식 결과를 지운다.
    setIsAnalyzing(true);
    setRecognizedPart(null);

    try {
      /**
       * 👉🏼 2026.11.08 선택한 사진의 URI를 FormData에 넣을 수 있는 File 객체로 변환한다.
       * new는 클래스가 정의한 형식을 바탕으로 새로운 객체(instance)를 생성할 때 사용하는 문법이다.
       */
      const imageFile = new File(selectedImage.uri);

      /**
       * 👉🏼 2026.11.08 이미지 파일을 multipart/form-data 형식으로 전송하기 위해 FormData 객체를 만든다.
       * append는 전송할 데이터를 `필드 이름과 값`의 형태로 추가하는 메서드이며, query_image는 Brickognize가 사진을 받을 때 요구하는 필드 이름이다.
       */
      const formData = new FormData();
      formData.append('query_image', imageFile);
      formData.append('name','Junseo');
      /**
       * 👉🏼 2026.11.08 fetch를 사용해 Brickognize API에 HTTP 요청을 보내고 서버 응답을 기다린다.
       * 첫 번째 인자에는 요청 주소를 전달하고, 두 번째 인자 객체에는 요청 방식과 헤더, 본문 등의 설정을 전달한다.
       */
      const response = await fetch(BRICKOGNIZE_PARTS_URL, {
        // POST는 서버에 사진과 같은 데이터를 전달할 때 사용하는 HTTP 요청 방식이다.
        method: 'POST',
        // Accept 헤더를 통해 서버 응답을 JSON 형식으로 받고 싶다는 정보를 전달한다.
        headers: {
          Accept: 'application/json',
        },
        // body에는 서버로 전송할 실제 사진 데이터가 들어 있는 formData를 지정한다.
        body: formData,
      });

      /**
       * response.ok는 HTTP 상태 코드가 성공 범위인지 나타내는 boolean 값이다.
       * 성공하지 않은 응답이라면 throw로 오류를 발생시켜 아래의 catch 블록에서 처리하도록 한다.
       */
      if (!response.ok) {
        throw new Error(
          `Brickognize request failed: ${response.status}`
        );
      }

      // response.json을 실행해 서버가 보낸 JSON 데이터를 JavaScript 객체로 변환한다.
      const data = await response.json();

      /**
       * 👉🏼 2026.11.08 응답의 items가 배열인지 확인한 뒤 가장 유사도가 높은 첫 번째 후보를 가져온다.
       * Array.isArray는 값이 배열인지 검사하고, `[0]`은 배열의 첫 번째 항목을 가리킨다. 삼항 연산자는 조건이 참이면 첫 번째 값을, 거짓이면 두 번째 값을 선택한다.
       */
      const topCandidate = Array.isArray(data.items)
        ? data.items[0]
        : null;

      if (!topCandidate) {
        showMessage(
          '인식 결과 없음',
          '사진에서 레고 부품을 찾지 못했습니다. 부품이 크게 보이는 사진으로 다시 시도해주세요.'
        );

        return;
      }

      // 인식 결과를 상태에 저장하면 React가 변경을 감지하고 결과 카드를 다시 렌더링한다.
      setRecognizedPart(topCandidate);
    } catch (error) {
      console.error(error);

      showMessage(
        '부품 인식 실패',
        '사진 전송 또는 서버 통신 중 문제가 발생했습니다. 다시 시도해주세요.'
      );
    } finally {
      // finally는 요청의 성공과 실패에 관계없이 항상 실행되므로 로딩 상태를 끄기에 적합하다.
      setIsAnalyzing(false);
    }
  }

  // 👉🏼 2026.11.08 인식된 부품의 외부 상세정보 페이지를 휴대전화 브라우저로 여는 함수이다.
  async function handleOpenPartLink() {
    // optional chaining을 사용해 recognizedPart가 없더라도 오류가 발생하지 않게 외부 링크 배열을 가져온다.
    const externalSites = recognizedPart?.external_sites;

    /**
     * externalSites가 배열이 아니거나 배열의 길이가 0이면 연결할 페이지가 없다고 안내하고 함수를 종료한다.
     * `===`는 값과 자료형이 모두 같은지 비교하는 일치 연산자이다.
     */
    if (!Array.isArray(externalSites) || externalSites.length === 0) {
      showMessage(
        '상세정보 없음',
        '이 부품에 연결된 상세정보 페이지가 없습니다.'
      );

      return;
    }

    /**
     * 👉🏼 2026.11.08 find를 사용해 배열을 순서대로 검사하고 이름이 bricklink인 첫 번째 항목을 찾는다.
     * `(site) => ...`는 각 배열 항목을 검사할 때 실행되는 화살표 함수이며, toLowerCase로 문자열을 소문자로 바꿔 대소문자 차이 없이 비교한다.
     */
    const brickLinkSite = externalSites.find(
      (site) => site.name?.toLowerCase() === 'bricklink'
    );

    /**
     * 👉🏼 2026.11.08 BrickLink를 찾았다면 해당 값을 사용하고, 찾지 못했다면 배열의 첫 번째 사이트를 선택한다.
     * 이처럼 `||`는 앞의 값이 없을 때 뒤의 값을 대신 선택하는 용도로도 사용할 수 있다.
     */
    const selectedSite = brickLinkSite || externalSites[0];

    /**
     * 👉🏼 2026.11.08 선택된 외부 사이트 객체를 console.log로 출력해 Expo 터미널에서 확인한다.
     * 이 로그는 앱 화면에는 표시되지 않으며, 개발 중 데이터의 구조와 실제 값을 확인하는 디버깅 용도로 사용한다.
     */
    console.log('Brickognize 외부 링크:', selectedSite);

    try {
      /**
       * Linking.openURL은 전달받은 URL을 처리할 수 있는 휴대전화 앱을 실행한다.
       * 현재 전달하는 값은 웹 주소이므로 휴대전화의 기본 브라우저가 열린다.
       */
      await Linking.openURL(selectedSite.url);
    } catch (error) {
      console.error(error);

      showMessage(
        '페이지 열기 실패',
        '부품 상세정보 페이지를 열지 못했습니다.'
      );
    }
  }
if (!hasStarted) {
  return (
    <View style={styles.startScreen}>
      <StatusBar style="dark" />

      <View style={styles.startContent}>
        <Text style={styles.startTitle}>
          Enter your LEGO set number to start
        </Text>

        <TextInput
          style={styles.setNumberInput}
          value={setNumber}
          onChangeText={(text) => {
            setSetNumber(text);
            setSetNumberError('');
          }}
          placeholder="Example: 75192"
          placeholderTextColor="#98A2B3"
          keyboardType="number-pad"
        />

        {setNumberError ? (
          <Text style={styles.setNumberError}>
            {setNumberError}
          </Text>
        ) : null}

        <Pressable
          style={styles.startButton}
          onPress={startApp}
        >
          <Text style={styles.startButtonText}>
            Start
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      {selectedImage && (
  <Pressable onPress={showResetModal}>
    <Text>처음부터 다시</Text>
  </Pressable>
  )}

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>레고 부품 찾기</Text>
        {setInfo && (
  <View>
    <Text>{setInfo.name}</Text>
    <Text>Set: {setInfo.set_num}</Text>
    <Text>Year: {setInfo.year}</Text>
    <Text>Parts: {setInfo.num_parts}</Text>
  </View>
)}
        <Text style={styles.subtitle}>
          부품 사진을 선택하고 가장 유사한 레고 부품을 확인해보세요.
        </Text>

        {/**
         * 👉🏼 2026.11.08 selectedImage 상태에 값이 있는지 확인해 서로 다른 화면을 표시한다.
         * JSX 안에서 삼항 연산자를 사용하며, 값이 있으면 선택한 사진을 보여주고 값이 없으면 안내 문구를 보여준다.
         */}
        <View style={styles.imageFrame}>
          {selectedImage ? (
            <Image
              // JSX의 바깥 중괄호는 JavaScript 값을 넣고, 안쪽 중괄호는 객체를 만든다.
              source={{ uri: selectedImage.uri }}
              style={styles.selectedImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Text style={styles.placeholderTitle}>선택한 사진이 없습니다</Text>
              <Text style={styles.placeholderText}>
                레고 부품이 선명하게 보이는 사진을 선택해주세요.
              </Text>
            </View>
          )}
        </View>

        {/**
         * 👉🏼 2026.11.08 Pressable은 사용자의 터치를 처리하는 버튼 역할의 컴포넌트이다.
         * onPress에는 터치할 때 실행할 함수를 전달하고, disabled에는 버튼을 비활성화할 조건을 전달한다. 버튼 문구도 selectedImage 상태에 따라 변경한다.
         */}
        <Pressable
          style={styles.secondaryButton}
          onPress={handleSelectImage}
          disabled={isAnalyzing}
        >
          <Text style={styles.secondaryButtonText}>
          {selectedImage ? '사진다시선택': '사진선택'}
          </Text>
        </Pressable>

        {/**
         * 👉🏼 2026.11.08 선택한 사진이 없거나 이미 분석 중이면 부품 인식 버튼을 비활성화한다.
         * style에 배열을 전달하면 여러 스타일을 순서대로 합칠 수 있고, `&&`를 사용하면 앞의 조건이 참일 때만 비활성화 스타일을 추가할 수 있다.
         * 버튼 내부에서는 isAnalyzing 값에 따라 로딩 화면과 기본 문구를 번갈아 렌더링한다.
         */}
        <Pressable
          style={[
            styles.primaryButton,
            (!selectedImage || isAnalyzing) && styles.disabledButton,
          ]}
          onPress={handleRecognizePart}
          disabled={!selectedImage || isAnalyzing}
        >
          {isAnalyzing ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color="#FFFFFF" size="small" />
              <Text style={styles.primaryButtonText}>부품 분석 중...</Text>
            </View>
          ) : (
            <Text style={styles.primaryButtonText}>부품 인식</Text>
          )}
        </Pressable>

        {/**
         * 👉🏼 2026.11.08 recognizedPart에 인식 결과가 저장되었을 때만 결과 카드를 렌더링한다.
         * `조건 && JSX` 형태는 조건이 참일 때만 해당 컴포넌트를 표시하는 조건부 렌더링 방식이다.
         */}
        {recognizedPart && (
          <View style={styles.resultCard}>
            <Text style={styles.resultLabel}>가장 유사한 부품</Text>

            <View style={styles.resultContent}>
              <Image
                source={{ uri: recognizedPart.img_url }}
                style={styles.resultImage}
                resizeMode="contain"
              />

              <View style={styles.resultDetails}>
                <Text style={styles.partName} numberOfLines={3}>
                  {recognizedPart.name}
                </Text>
                <Text style={styles.partMeta}>부품 번호 {recognizedPart.id}</Text>
                {/* score는 0~1 범위이므로 100을 곱하고 Math.round로 반올림해 백분율로 표시한다. */}
                <Text style={styles.partMeta}>
                  유사도 {Math.round(recognizedPart.score * 100)}%
                </Text>
              </View>
            </View>
            {/* 👉🏼 2026.11.08 버튼을 누르면 handleOpenPartLink를 실행해 외부 상세정보 페이지를 연다. */}
            <Pressable
              style={styles.externalLinkButton}
              onPress={handleOpenPartLink}
            >
              <Text style={styles.externalLinkButtonText}>
                부품 상세정보 보기
              </Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      <Modal
        visible={isMessageModalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeMessage}
      >
        <Modal
  visible={resetVisible}
  transparent={true}
  animationType="fade"
  onRequestClose={closeResetModal}
>
  <View style={{
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)"
  }}>
    <View style={{
      backgroundColor: "white",
      padding: 25,
      borderRadius: 15,
      width: "80%",
      alignItems: "center"
    }}>
      <Text style={{ fontSize: 18, marginBottom: 20 }}>
        처음부터 다시 시작할까요?
      </Text>

      <Pressable onPress={closeResetModal}>
        <Text>취소</Text>
      </Pressable>

      <Pressable onPress={resetApp}>
        <Text>초기화</Text>
      </Pressable>
    </View>
  </View>
</Modal>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{modalTitle}</Text>
            <Text style={styles.modalMessage}>{modalMessage}</Text>

            <Pressable style={styles.modalButton} onPress={closeMessage}>
              <Text style={styles.modalButtonText}>확인</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  startScreen: {
  flex: 1,
  backgroundColor: '#F5F6F8',
},

startContent: {
  flex: 1,
  justifyContent: 'center',
  paddingHorizontal: 24,
},

startTitle: {
  color: '#172033',
  fontSize: 28,
  fontWeight: '700',
  textAlign: 'center',
  marginBottom: 32,
},

setNumberInput: {
  width: '100%',
  height: 58,
  paddingHorizontal: 18,
  borderWidth: 1,
  borderColor: '#CBD2DC',
  borderRadius: 14,
  backgroundColor: '#FFFFFF',
  fontSize: 18,
  textAlign: 'center',
},

setNumberError: {
  color: '#D92D20',
  fontSize: 14,
  textAlign: 'center',
  marginTop: 10,
},

startButton: {
  width: '100%',
  marginTop: 18,
  paddingVertical: 15,
  borderRadius: 12,
  backgroundColor: '#2563EB',
  alignItems: 'center',
},

startButtonText: {
  color: '#FFFFFF',
  fontSize: 17,
  fontWeight: '700',
},
  screen: {
    flex: 1,
    backgroundColor: '#F5F6F8',
  },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    paddingTop: 72,
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  title: {
    color: '#172033',
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    marginTop: 8,
    marginBottom: 24,
    color: '#667085',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  /**
   * 👉🏼 2026.11.08 사진 미리보기 영역의 크기와 모양을 지정한다.
   * aspectRatio로 너비와 높이의 비율을 정하고, overflow를 hidden으로 설정해 둥근 영역 밖으로 나온 이미지를 잘라낸다.
   */
  imageFrame: {
    width: '100%',
    aspectRatio: 1.35,
    overflow: 'hidden',
    borderRadius: 18,
    backgroundColor: '#E9ECF1',
  },
  selectedImage: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  placeholderTitle: {
    color: '#344054',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  placeholderText: {
    marginTop: 6,
    color: '#8A94A6',
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  /**
   * 👉🏼 2026.11.08 사진 선택 버튼은 흰색 배경과 테두리를 사용하는 보조 버튼으로 구성한다.
   * padding으로 버튼 안쪽 여백을 확보하고, borderRadius로 모서리를 둥글게 만든다.
   */
  secondaryButton: {
    width: '100%',
    marginTop: 16,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: '#CBD2DC',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#344054',
    fontSize: 16,
    fontWeight: '600',
  },
  primaryButton: {
    width: '100%',
    marginTop: 10,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#2563EB',
    alignItems: 'center',
  },
  disabledButton: {
    backgroundColor: '#AAB7CF',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  /**
   * 👉🏼 2026.11.08 인식된 부품 정보를 하나의 카드처럼 구분해 보여주는 스타일이다.
   * 카드 내부의 resultContent에는 flexDirection을 row로 지정해 부품 이미지와 설명을 가로 방향으로 배치한다.
   */
  resultCard: {
    width: '100%',
    marginTop: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E1E5EC',
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },
  resultLabel: {
    marginBottom: 14,
    color: '#667085',
    fontSize: 13,
    fontWeight: '600',
  },
  resultContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  resultImage: {
    width: 92,
    height: 92,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
  },
  resultDetails: {
    flex: 1,
    marginLeft: 16,
  },
  partName: {
    color: '#172033',
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '700',
  },
  partMeta: {
    marginTop: 5,
    color: '#667085',
    fontSize: 14,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  modalContent: {
    width: '100%',
    maxWidth: 340,
    padding: 24,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },
  modalTitle: {
    color: '#172033',
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  modalMessage: {
    marginTop: 10,
    color: '#667085',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  modalButton: {
    width: '100%',
    marginTop: 22,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#2563EB',
    alignItems: 'center',
  },
  modalButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  // 👉🏼 2026.11.08 외부 링크 버튼은 파란 테두리를 사용해 주요 인식 버튼과 시각적으로 구분한다.
  externalLinkButton: {
    width: '100%',
    marginTop: 18,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#2563EB',
    borderRadius: 10,
    alignItems: 'center',
  },

  externalLinkButtonText: {
    color: '#2563EB',
    fontSize: 15,
    fontWeight: '600',
  },
});
