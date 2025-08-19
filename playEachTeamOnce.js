class PlayEachTeamOnceScheduler {
    constructor(teams, games) {
        this.teams = teams;
        this.games = games;
    }

    generateMatchups() {
        const matchups = [];
        // Generate one matchup per team pair
        for (let i = 0; i < this.teams.length; i++) {
            for (let j = i + 1; j < this.teams.length; j++) {
                matchups.push({
                    teams: [this.teams[i], this.teams[j]],
                    game: null,
                    round: null
                });
            }
        }
        return this.shuffleArray(matchups);
    }

    assignGames(matchups, teamGameCounts) {
        // Each team plays each other once, distribute games evenly
        for (const matchup of matchups) {
            const [team1, team2] = matchup.teams;
            
            // Find the game that these teams have played least
            const gameUsageCounts = this.games.map(game => ({
                game,
                count: teamGameCounts[team1].byGame[game] + teamGameCounts[team2].byGame[game]
            }));
            gameUsageCounts.sort((a, b) => a.count - b.count);
            
            const selectedGame = gameUsageCounts[0].game;
            matchup.game = selectedGame;
            teamGameCounts[team1].byGame[selectedGame]++;
            teamGameCounts[team2].byGame[selectedGame]++;
            teamGameCounts[team1].total++;
            teamGameCounts[team2].total++;
        }
        return matchups;
    }

    shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array;
    }
}
