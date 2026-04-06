export const DEFAULT_DICE_COLOR = '#FF3B3B';

export const DICE_COLORS = ['#FF3B3B', '#FFD700', '#A020F0', '#00B4D8', '#06D6A0', '#F77F00'];

export const enrichPlayer = (player) => ({
  id: player.id,
  name: player.name,
  gender: player.gender,
  diceColor: player.diceColor || DEFAULT_DICE_COLOR,
  diceValue: Number(player.diceValue || 0),
  nbGorgeesABoire: Number(player.nbGorgeesABoire || 0),
  nbGorgeesADistrib: Number(player.nbGorgeesADistrib || 0),
  aFaitUn: Boolean(player.aFaitUn),
  hasAbandoned: Boolean(player.hasAbandoned),
  sixGivenBy: Array.isArray(player.sixGivenBy) ? player.sixGivenBy : [],
  oneTriggeredBy: Array.isArray(player.oneTriggeredBy) ? player.oneTriggeredBy : [],
  initialDiceValue: player.initialDiceValue ?? null,
  rerollDiceValue: player.rerollDiceValue ?? null,
  specialAntoineMarine: Boolean(player.specialAntoineMarine),
});

export const rollDice = () => Math.floor(Math.random() * 6) + 1;

const randomAlea100 = () => Math.floor(Math.random() * 100) + 1;

const withRoundDefaults = (players) => {
  return players.map((player) => ({
    ...player,
    initialDiceValue: player.diceValue,
    rerollDiceValue: null,
    nbGorgeesABoire: 0,
    nbGorgeesADistrib: 0,
    aFaitUn: false,
    oneTriggeredBy: [],
    specialAntoineMarine: false,
  }));
};

const normalizeName = (name) => String(name || '').trim().toLowerCase();

const countByFace = (players) => {
  const counts = [0, 0, 0, 0, 0, 0];
  players.forEach((player) => {
    const value = player.diceValue;
    if (value >= 1 && value <= 6) {
      counts[value - 1] += 1;
    }
  });
  return counts;
};

const tousLesMeme = (players) => {
  let i = 1;
  let pasPareil = true;
  while (i < players.length && pasPareil) {
    if (players[i].diceValue === players[i - 1].diceValue) {
      i += 1;
    } else {
      pasPareil = false;
    }
  }
  return pasPareil;
};

const tousLesMemeNbGorgees = (players) => {
  players.forEach((player) => {
    player.nbGorgeesABoire = player.diceValue;
  });
  return players;
};

const tousLesMemeSaufUn = (players) => {
  const counts = countByFace(players);
  return counts.some((count) => count === players.length - 1);
};

const tousLesMemeSaufUnNbGorgees = (players) => {
  const counts = countByFace(players);
  let nbGorgees = 0;

  counts.forEach((count, index) => {
    if (count === players.length - 1) {
      nbGorgees = index + 1;
    }
  });

  players.forEach((player) => {
    if (player.diceValue !== nbGorgees) {
      player.nbGorgeesABoire = nbGorgees;
    }
  });

  return players;
};

const verificationSuite = (players) => {
  let suite = true;
  const counts = countByFace(players);

  let firstTrouve = false;
  let i = 0;
  let nbTrouve = 0;

  while (i < counts.length && suite && nbTrouve !== players.length) {
    if (counts[i] === 0 && !firstTrouve) {
      i += 1;
    } else if (counts[i] === 1 && !firstTrouve) {
      firstTrouve = true;
      nbTrouve += 1;
      i += 1;
    } else if (counts[i] === 1 && firstTrouve) {
      nbTrouve += 1;
      i += 1;
    } else {
      suite = false;
    }
  }

  if (players.length !== nbTrouve) {
    suite = false;
  }

  return suite;
};

const verificationSuiteNbGorgees = (players) => {
  players.forEach((player) => {
    player.nbGorgeesABoire = 1;
  });
  return players;
};

const desMoinsEleve = (players) => {
  const moinsHaut = [];
  let nb = 0;
  let trouve = false;
  let playerName = '';

  while (nb < players.length && !trouve) {
    if (players[nb].diceValue > 1) {
      moinsHaut.push(players[nb]);
      trouve = true;
      playerName = players[nb].name;
    }
    nb += 1;
  }

  for (let i = 1; i < players.length; i += 1) {
    if (moinsHaut.length === 0) {
      break;
    }

    if (moinsHaut[0].diceValue > players[i].diceValue && players[i].diceValue > 1) {
      moinsHaut.length = 0;
      moinsHaut.push(players[i]);
    } else if (
      moinsHaut[0].diceValue === players[i].diceValue &&
      players[i].name.toLowerCase() !== playerName.toLowerCase()
    ) {
      moinsHaut.push(players[i]);
    }
  }

  if (moinsHaut.length > 0) {
    if (moinsHaut[0].diceValue > 3) {
      moinsHaut.forEach((player) => {
        player.nbGorgeesABoire += 2;
      });
    } else {
      moinsHaut.forEach((player) => {
        player.nbGorgeesABoire += 1;
      });
    }
  }

  return players;
};

const distribueUnSix = (players) => {
  players.forEach((player) => {
    if (player.diceValue === 6) {
      player.nbGorgeesADistrib = 2;
    }
  });
  return players;
};

const verificationUn = (players) => {
  const joueurUn = [];

  players.forEach((player) => {
    if (player.diceValue === 1) {
      const nb = rollDice();
      player.diceValue = nb;
      player.rerollDiceValue = nb;
      player.nbGorgeesABoire = nb;
      player.aFaitUn = true;
      joueurUn.push(player);
    }
  });

  players.forEach((player) => {
    joueurUn.forEach((onePlayer) => {
      if (player.id !== onePlayer.id && player.diceValue === onePlayer.diceValue) {
        player.nbGorgeesABoire += onePlayer.diceValue;
        player.oneTriggeredBy = [...(player.oneTriggeredBy || []), onePlayer.name];
      }
    });
  });

  return players;
};

const defaiteAlea = (players) => {
  const valeur = randomAlea100();

  if (valeur >= 0 && valeur < players.length) {
    players[valeur].nbGorgeesABoire = 5;
    players[valeur].diceValue = 0;
    return players;
  }

  return null;
};

const applyAntoineMarineRule = (players) => {
  const hasAntoineSix = players.some(
    (player) => normalizeName(player.name) === 'antoine' && player.diceValue === 6
  );

  if (!hasAntoineSix) {
    return players;
  }

  players.forEach((player) => {
    if (normalizeName(player.name) === 'marine') {
      player.nbGorgeesABoire += 1;
      player.specialAntoineMarine = true;
    }
  });

  return players;
};

export const checkResult = (players) => {
  let listPlayer = withRoundDefaults(players.map((player) => ({ ...player })));

  const finalizeRule = (rule) => {
    listPlayer = applyAntoineMarineRule(listPlayer);
    return { players: listPlayer, rule };
  };

  const listPlayerDefaite = defaiteAlea(listPlayer);
  if (listPlayerDefaite != null) {
    listPlayer = listPlayerDefaite;
    return finalizeRule('defaiteAlea');
  }

  if (tousLesMeme(listPlayer)) {
    listPlayer = tousLesMemeNbGorgees(listPlayer);
    return finalizeRule('tousLesMeme');
  }

  if (tousLesMemeSaufUn(listPlayer)) {
    listPlayer = tousLesMemeSaufUnNbGorgees(listPlayer);
    return finalizeRule('tousLesMemeSaufUn');
  }

  if (verificationSuite(listPlayer)) {
    listPlayer = verificationSuiteNbGorgees(listPlayer);
    return finalizeRule('suiteParfaite');
  }

  listPlayer = desMoinsEleve(listPlayer);
  listPlayer = distribueUnSix(listPlayer);
  listPlayer = verificationUn(listPlayer);
  return finalizeRule('normal');
};

export const rollAllDice = (players) => {
  const rolledPlayers = players.map((player) => ({
    ...player,
    diceValue: rollDice(),
    initialDiceValue: null,
    rerollDiceValue: null,
  }));

  return checkResult(rolledPlayers);
};

export const getGameResult = (players, rule) => {
  const labels = {
    defaiteAlea: 'Défaite aléa : un dé est tombé de la table.',
    tousLesMeme: 'Tous les mêmes : tout le monde boit.',
    tousLesMemeSaufUn: 'Tous les mêmes sauf un : le joueur différent boit.',
    suiteParfaite: 'Suite parfaite : 1 gorgée pour tous.',
    normal: 'Partie normale : le plus petit dé supérieur à 1 boit.',
  };

  const specialApplied = players.some((player) => player.specialAntoineMarine);

  if (rule && labels[rule]) {
    const base = labels[rule];
    if (specialApplied) {
      return `${base} Règle spéciale : Antoine a fait 6, Marine boit 1 gorgée.`;
    }
    return base;
  }

  const total = players.reduce((sum, player) => sum + (player.nbGorgeesABoire || 0), 0);
  return `Total de la manche : ${total} gorgées.`;
};

export const createFreshBoardState = (initialPlayers) => {
  const players = initialPlayers.map((player) =>
    enrichPlayer({
      ...player,
      hasAbandoned: false,
      diceValue: 0,
      nbGorgeesABoire: 0,
      nbGorgeesADistrib: 0,
      aFaitUn: false,
      sixGivenBy: [],
      oneTriggeredBy: [],
    })
  );

  return {
    players,
    totalByPlayer: initialPlayers.reduce((acc, player) => {
      acc[player.id] = 0;
      return acc;
    }, {}),
    showResults: false,
    round: 1,
    roundRule: null,
  };
};
